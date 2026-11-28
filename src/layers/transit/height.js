import {
  FLOOR_REREAD_ATTEMPTS,
  FLOOR_REREAD_MS,
  FLOOR_WARM_PER_POLL,
  TRANSIT_POLL_MS,
  HEIGHT_SAMPLE_MAX_ALTITUDE_M,
  MESH_PROBES_PER_POLL,
  MESH_OFFER_PER_PASS,
  MESH_SAMPLE_MAX_CAMERA_M,
  MESH_MISS_MAX_REST_POLLS,
  MESH_MISS_CELLS_KEPT,
  withinViewBounds,
} from './policy.js';
import { heightsOf } from '../../queries/heights.js';

/** Surface preparation off the render path, shared by markers and history. */
export function createHeight({ state, services, parts }) {
  const { governorRequestRender } = services.render;
  const {
    cachedGroundFloor,
    cachedMeshFloor,
    neighborFloorM,
    warmGroundFloor,
    coarseFloorCoord,
    GROUND_FLOOR_LIFT_M,
  } = services.ground;

  /**
   * Whether ground matters at this camera. Above the gate a few metres of
   * terrain are invisible, so the fleet renders on the ellipsoid and nothing
   * is warmed — a national view must not queue a country's worth of cells.
   * @returns {boolean}
   */
  function nearGround() {
    return parts.rendering.cameraHeightM() <= HEIGHT_SAMPLE_MAX_ALTITUDE_M;
  }

  /**
   * The floor under a vehicle, and the best fallback if its own cell is cold.
   * @param {number} lat
   * @param {number} lon
   * @returns {{cell: string, height: number|null, prior: number|null}}
   */
  const terrainPoint = { lon: 0, lat: 0 };
  function requestHeight(lat, lon, entry = null) {
    const coarse = coarseFloorCoord(lat, lon);
    const cell = `${coarse.lat},${coarse.lon}`;
    const fixtureFloor =
      entry?.qaFloorM ?? state._qaFixtureFloors?.get(entry?.key);
    if (Number.isFinite(fixtureFloor))
      return { cell, height: fixtureFloor, prior: null };
    // On a terrain globe, use the loaded surface under the marker. This is
    // synchronous cache work and does not launch a terrain request.
    const globe = parts.rendering.globeSurface();
    if (globe !== 'none') {
      terrainPoint.lon = lon;
      terrainPoint.lat = lat;
      const rendered = heightsOf(state._viewer).now(terrainPoint, {
        against: 'terrain',
      });
      const flat = globe === 'flat';
      if (rendered !== null || flat)
        return {
          cell,
          height: (flat ? 0 : rendered) + GROUND_FLOOR_LIFT_M,
          prior: null,
        };
    }
    const floor = cachedGroundFloor(lat, lon);
    if (Number.isFinite(floor)) {
      return { cell, height: floor + GROUND_FLOOR_LIFT_M, prior: null };
    }
    if (!nearGround()) {
      // Far enough away that the ellipsoid is indistinguishable from the
      // street: draw, do not wait, do not warm.
      return { cell, height: null, prior: 0 };
    }
    const neighbour = neighborFloorM(coarse);
    return {
      cell,
      height: null,
      // A neighbouring floor is a coarse prior, never a clearance guarantee.
      prior: Number.isFinite(neighbour)
        ? neighbour + GROUND_FLOOR_LIFT_M
        : null,
    };
  }

  /** A vehicle no longer rendered needs nothing released: cells are shared. */
  function releaseVehicle() {}

  /**
   * Swedish fork: sort `cells` by `tier` — the cell a vehicle in view is
   * drawn in or reported from, then the rest of those vehicles' cells (their
   * tiles are drawn, so a probe there reads), then the same two for vehicles
   * out of view — each tier nearest the camera's subpoint first. A 25 m
   * error is plain to see where a vehicle is drawn near the camera, and lost
   * far off; the sampler reads only near the viewer anyway. Without a
   * subpoint the order within a tier is kept.
   * @param {Array<{lat: number, lon: number, tier: number}>} cells
   * @returns {object[]} `cells`, sorted.
   */
  function nearestFirst(cells) {
    const view = parts.rendering.viewerSubpoint?.();
    const lat0 = view?.viewerLat,
      lon0 = view?.viewerLon;
    const placed = Number.isFinite(lat0) && Number.isFinite(lon0);
    const k = placed ? Math.cos((lat0 * Math.PI) / 180) ** 2 : 0;
    for (const cell of cells)
      cell.away = placed
        ? (cell.lat - lat0) ** 2 +
          k * (((cell.lon - lon0 + 540) % 360) - 180) ** 2
        : 0;
    return cells.sort((a, b) => a.tier - b.tier || a.away - b.away);
  }

  /**
   * Swedish fork: append to `queue`, up to MESH_OFFER_PER_PASS in all, the
   * poll's sorted cells from the cursor on that the sampler has not looked
   * at yet. The order is sorted once a poll, in its first pass that can
   * probe; a reread goes on where the last left off, and a cell that turns
   * warm meanwhile sorts the order again (`meshColdSeen`).
   * @param {object[]} queue
   * @returns {boolean} Whether every cell left was offered.
   */
  function offerFromCursor(queue) {
    while (
      meshCursor < meshOrder.length &&
      meshWalked.has(meshOrder[meshCursor].cell)
    )
      meshCursor += 1;
    let i = meshCursor;
    for (; i < meshOrder.length && queue.length < MESH_OFFER_PER_PASS; i++)
      if (!meshWalked.has(meshOrder[i].cell)) queue.push(meshOrder[i]);
    return i >= meshOrder.length;
  }

  /**
   * Swedish fork: after a mesh call, a cell tried this poll that still has
   * no reading rests before it is tried again (MESH_MISS_MAX_REST_POLLS);
   * one that has a reading is forgotten. Without the mesh read in the
   * ground service, nothing rests.
   * @param {number} from Index in `meshTried` where this call's cells begin.
   */
  function restMissedCells(from) {
    if (!cachedMeshFloor) return;
    let i = 0;
    for (const key of meshTried) {
      if (i++ < from) continue;
      const comma = key.indexOf(',');
      const lat = Number(key.slice(0, comma)),
        lon = Number(key.slice(comma + 1));
      if (cachedMeshFloor(lat, lon) != null) {
        meshMisses.delete(key);
        continue;
      }
      const misses = (meshMisses.get(key)?.misses ?? 0) + 1;
      meshMisses.delete(key);
      meshMisses.set(key, {
        misses,
        until: meshPoll + Math.min(2 ** (misses - 1), MESH_MISS_MAX_REST_POLLS),
      });
      if (meshMisses.size > MESH_MISS_CELLS_KEPT)
        meshMisses.delete(meshMisses.keys().next().value);
    }
  }

  let cellCursors = new WeakMap();
  let budgetAt = -Infinity;
  let demUsed = new Set(),
    meshUsed = 0;
  // Swedish fork: the cells the mesh sampler has probed this poll (it adds
  // them; a cell is probed once a poll, as when the budget was spent in the
  // first pass), the cells it has looked at (probed, passed by as read, or
  // out of reach: a reread offers the ones after them), the poll count, and
  // the cells resting after a miss. `meshDone`: a pass this poll offered
  // every cell left and the sampler walked them all with budget to spare,
  // so the poll's rereads queue none but the selected vehicle's.
  let meshTried = new Set(),
    meshWalked = new Set(),
    meshPoll = 0,
    meshDone = false;
  // Swedish fork: the poll's mesh queue, sorted once (again only when a
  // cell seen cold this poll has turned warm), where the last pass left off
  // in it, and the cells seen cold this poll and not yet sorted in. Vehicles
  // and their cells arrive with a poll, so within its rereads a cell can
  // only join the queue by turning warm.
  let meshOrder = null,
    meshCursor = 0,
    meshColdSeen = new Set();
  const meshMisses = new Map();
  function rereadFloors() {
    state._floorTimer = null;
    if (!state._enabled) return;
    const onGround = nearGround(),
      candidates = [];
    // Swedish fork: each vehicle's own cells, where it is drawn and where it
    // last reported, ahead of its path and history in the mesh queue.
    const ownCells = new Set();
    const entries = [...state._vehicles.values()].filter(
      (entry) =>
        entry.key === state._selectedKey ||
        state._visible.has(entry) ||
        withinViewBounds(state._viewBounds, entry.segment?.from || entry.to),
    );
    entries.sort(
      (a, b) =>
        Number(b.key === state._selectedKey) -
        Number(a.key === state._selectedKey),
    );
    for (const entry of entries) {
      const cells = new Map();
      const collect = (point, answer) => {
        if (!onGround) return;
        // A cell keeps the last point offered in it: the path is walked
        // oldest first, so that is where the vehicle is now or about to be,
        // and the mesh sampler reads the surface there.
        const held = cells.get(answer.cell);
        if (held) {
          held.lat = point.lat;
          held.lon = point.lon;
        } else
          cells.set(answer.cell, {
            lat: point.lat,
            lon: point.lon,
            cell: answer.cell,
            warm: answer.height !== null,
          });
      };
      parts.trails.prepareEntry(entry, collect);
      const newest = entry.fixes.at(-1);
      const answer = requestHeight(newest.lat, newest.lon, entry);
      entry.heightCell = answer.cell;
      // The selected vehicle's path also offers its history, newest segment
      // first; the vehicle's own cell is read where its newest fix is.
      const own = cells.get(answer.cell);
      if (own) {
        own.lat = newest.lat;
        own.lon = newest.lon;
      }
      ownCells.add(answer.cell);
      const drawn = entry.sample;
      if (Number.isFinite(drawn?.lat) && Number.isFinite(drawn?.lon)) {
        const at = coarseFloorCoord(drawn.lat, drawn.lon);
        ownCells.add(`${at.lat},${at.lon}`);
      }
      if (answer.height !== null) {
        entry.heightM = answer.height;
        entry.heightResolved = true;
        if (entry.heightPending) {
          entry.heightPending = false;
          state._visibilityDirty = true;
        }
      }
      candidates.push({
        entry,
        cells: [...cells.values()],
        cursor: 0,
        start: cellCursors.get(entry) || 0,
      });
    }
    const selectedCells =
      candidates[0]?.entry.key === state._selectedKey
        ? candidates[0].cells.slice(0, 12)
        : [];
    const ordered = [...selectedCells],
      seen = new Set(selectedCells.map((cell) => cell.cell));
    const start = candidates.length
      ? state._floorCursor % candidates.length
      : 0;
    let remaining = true;
    while (remaining) {
      remaining = false;
      for (let i = 0; i < candidates.length; i++) {
        const candidate = candidates[(start + i) % candidates.length];
        if (candidate.cursor >= candidate.cells.length) continue;
        const index =
          (candidate.start + candidate.cursor++) % candidate.cells.length;
        const cell = candidate.cells[index];
        remaining = true;
        if (!seen.has(cell.cell)) {
          seen.add(cell.cell);
          ordered.push({
            ...cell,
            entry: candidate.entry,
            next: (index + 1) % candidate.cells.length,
          });
        }
      }
    }
    state._floorCursor += FLOOR_WARM_PER_POLL;
    const dem = [],
      mesh = [],
      others = [];
    // Swedish fork: the mesh is read only over the 3D tiles (the globe
    // hidden), settled, with the camera low enough, so elsewhere no queue is
    // built.
    const meshLeft =
      parts.rendering.globeSurface() === 'none' &&
      parts.rendering.cameraHeightM() <= MESH_SAMPLE_MAX_CAMERA_M &&
      parts.rendering.surfaceSettled?.() !== false
        ? MESH_PROBES_PER_POLL - meshUsed
        : 0;
    // Swedish fork: a warm cell for the mesh queue, unless it has been
    // looked at this poll or rests after a miss; tiered for the sort.
    const consider = (cell) => {
      if (meshWalked.has(cell.cell)) return;
      if (meshMisses.get(cell.cell)?.until > meshPoll) {
        // Read meanwhile some other way (the cockpit's probe, another
        // layer): no longer resting.
        if (cachedMeshFloor?.(cell.lat, cell.lon) == null) return;
        meshMisses.delete(cell.cell);
      }
      const shown = state._visible?.has(cell.entry) === true;
      cell.tier = (ownCells.has(cell.cell) ? 0 : 1) + (shown ? 0 : 2);
      others.push(cell);
    };
    // Swedish fork: whether a cell seen cold this poll has turned warm.
    let fresh = false;
    // Swedish fork: how many of the cold cells are the selected vehicle's.
    let selectedDem = 0;
    for (let i = 0; i < ordered.length; i++) {
      const cell = ordered[i];
      if (cell.warm) {
        // Swedish fork: a warm cell goes to the mesh queue, the selected
        // vehicle's first, then by tier, nearest the camera first (below).
        // It used to be the first 40 in the fleet's rotation, each costing
        // a place whether or not it was probed: on Västerbron most of the
        // deck's cells were never read, and a bus there was drawn on the
        // terrain model's water, 25 m under the deck. Once the poll's queue
        // is sorted, a reread only looks for cells newly warm.
        if (meshLeft <= 0) continue;
        if (i < selectedCells.length) {
          mesh.push(cell);
          continue;
        }
        if (!meshOrder) {
          if (meshColdSeen.size) meshColdSeen.delete(cell.cell);
          consider(cell);
        } else if (!fresh && meshColdSeen.size && meshColdSeen.has(cell.cell))
          fresh = true;
        continue;
      }
      if (i >= selectedCells.length) meshColdSeen.add(cell.cell);
      if (demUsed.has(cell.cell) || demUsed.size < FLOOR_WARM_PER_POLL) {
        demUsed.add(cell.cell);
        dem.push(cell);
        if (i < selectedCells.length) selectedDem += 1;
        if (cell.entry) cellCursors.set(cell.entry, cell.next);
      }
    }
    let offeredAll = true;
    if (meshLeft > 0) {
      // A cell turned warm since the sort (its terrain landed): sort again.
      if (fresh) {
        for (let i = selectedCells.length; i < ordered.length; i++)
          if (ordered[i].warm) {
            meshColdSeen.delete(ordered[i].cell);
            consider(ordered[i]);
          }
        meshOrder = null;
        meshDone = false;
      }
      if (!meshDone) {
        if (!meshOrder) {
          meshOrder = nearestFirst(others);
          meshCursor = 0;
        }
        offeredAll = offerFromCursor(mesh);
      }
    }
    // Swedish fork: the cold cells in one warm call, not slices of 8, as the
    // terrain service fills each paced request with up to 64 of them
    // (services/terrainHeights.js). The selected vehicle's own (at most 12;
    // a ridden vehicle is the selected one) go first, in a call of their own,
    // so its floor does not wait behind a full request.
    if (selectedDem) warmGroundFloor(dem.slice(0, selectedDem));
    if (dem.length > selectedDem) warmGroundFloor(dem.slice(selectedDem));
    // Swedish fork: the budget counts the probes taken, so cells already
    // read pass by for free and a pass that could not probe (tiles still
    // streaming) leaves the budget to the next. A count that is no number
    // spends it all, so nothing can probe past the bound.
    if (meshLeft > 0 && mesh.length) {
      const before = meshTried.size,
        walkedBefore = meshWalked.size;
      const taken = parts.rendering.sampleMeshFloors(mesh, {
        max: meshLeft,
        attempted: meshTried,
        walked: meshWalked,
      });
      meshUsed += Number.isFinite(taken) ? taken : meshLeft;
      restMissedCells(before);
      // Past its gates the sampler stops early only at its cap: a smaller
      // take that walked cells walked every cell offered, and with every
      // cell left offered there is nothing for a reread to do until the next
      // poll or a newly warm cell. A call that walked none (it returned at a
      // gate) leaves the poll open.
      if (
        offeredAll &&
        Number.isFinite(taken) &&
        taken < meshLeft &&
        meshWalked.size > walkedBefore
      )
        meshDone = true;
    }
    // Cached completions can be adopted now; asynchronous completions are
    // adopted by the next bounded reread.
    for (const entry of entries) parts.trails.prepareEntry(entry);
    parts.rendering.requestVisibility();
    governorRequestRender('transit-floor');
    if (state._floorAttempts++ < FLOOR_REREAD_ATTEMPTS)
      state._floorTimer = setTimeout(rereadFloors, FLOOR_REREAD_MS);
  }

  /** Start a fresh re-read cycle. Called once per poll, never per frame. */
  function anchorFloors() {
    if (state._floorTimer) {
      clearTimeout(state._floorTimer);
      state._floorTimer = null;
    }
    state._floorAttempts = 0;
    const now = performance.now();
    if (now - budgetAt >= TRANSIT_POLL_MS) {
      demUsed = new Set();
      meshUsed = 0;
      meshTried = new Set();
      meshWalked = new Set();
      meshDone = false;
      meshOrder = null;
      meshCursor = 0;
      meshColdSeen = new Set();
      meshPoll += 1;
      budgetAt = now;
    }
    rereadFloors();
  }

  function clear() {
    budgetAt = -Infinity;
    cellCursors = new WeakMap();
    demUsed.clear();
    meshUsed = 0;
    meshTried = new Set();
    meshWalked = new Set();
    meshDone = false;
    meshOrder = null;
    meshCursor = 0;
    meshColdSeen = new Set();
    meshPoll = 0;
    meshMisses.clear();
    if (state._floorTimer) {
      clearTimeout(state._floorTimer);
      state._floorTimer = null;
    }
    state._floorAttempts = 0;
    state._heightDirty.clear();
  }

  return {
    nearGround,
    requestHeight,
    releaseVehicle,
    anchorFloors,
    rereadFloors,
    clear,
  };
}
