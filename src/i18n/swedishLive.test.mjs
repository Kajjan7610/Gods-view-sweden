// Swedish fork: "Live" for live data (a layer's feed, a list of what is
// moving) reads as Swedish, as most other languages translate it (German
// keeps "Live"); the timeline's button that goes back to the present uses the
// same word, and a playing broadcast has its own, "Direkt". A card's reading
// shows its source and age, without the word (upstream #1967).
import assert from 'node:assert/strict';
import test from 'node:test';
import { setLocale, t } from './index.js';
import sameAsEnglish from './same-as-english.json' with { type: 'json' };

const STATUS = ['Live'];

test('a moving item’s status reads in Swedish', (t_) => {
  t_.after(() => setLocale('en'));
  setLocale('sv');
  assert.equal(t('Live'), 'Realtid');
  assert.equal(t('Back to live'), 'Tillbaka till realtid');
  assert.equal(
    t('Back to live at the starting view'),
    'Tillbaka till realtid i startvyn',
  );
  assert.equal(t('Live', { context: 'video stream' }), 'Direkt');
  for (const text of STATUS)
    assert.ok(!sameAsEnglish.sv.includes(text), `${text} is not English`);
});
