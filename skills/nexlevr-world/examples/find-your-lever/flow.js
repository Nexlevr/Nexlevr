// Find your lever: the questions, the plan and the message. The 3D set is in scene.js and is optional:
// if it can't load, everything here still works.

const $ = id => document.getElementById(id);

// Making this for your own brand? Change these two, the questions and plans below, and the name, logo and email in index.html.
// Until you do, every message goes to Nexlevr.
const PHONE = '917603914829', SITE = 'https://nexlevr.janeeshp.com';

// ask: a question this business really hears. who: what they call the people they serve.
const KINDS = {
  shop: {label: 'Shop or café', who: 'customers', ask: 'Are you open now?'},
  salon: {label: 'Salon, clinic or gym', who: 'clients', ask: 'Any slot free today?'},
  classes: {label: 'Classes or coaching', who: 'students', ask: 'When does the next batch start?'},
  agency: {label: 'Agency or freelance', who: 'clients', ask: 'What would this cost?'},
  store: {label: 'Online store', who: 'customers', ask: 'Where is my order?'},
  other: {label: 'Something else', who: 'customers', ask: 'How much is it?'},
};

// box: the word on the crate. the: how it reads in a sentence. page and more: the matching service.
const JOBS = {
  replies: {
    label: 'Answering the same questions', box: 'Replies', the: 'the replies', page: '/ai-automation', more: 'How we automate',
    does: k => `An AI assistant answers “${k.ask}” and the other usual questions, day and night.`,
    stays: k => `Upset ${k.who}, special requests, and anything the assistant isn't sure about.`,
    today: () => 'Scroll through your last 50 chats. Write down the five questions you see most and your best answer to each. Save them as quick replies in WhatsApp Business.',
  },
  followups: {
    label: 'Chasing people who asked', box: 'Follow-ups', the: 'the follow-ups', page: '/ai-automation', more: 'How we automate',
    does: () => 'Every new enquiry gets a reply, a reminder and a place on one list, without you having to remember.',
    stays: () => 'The real conversation. You step in when someone is ready to talk.',
    today: k => `List the ${k.who} who asked you something in the last 30 days and then went quiet. Write to the five most recent, one by one, using their name.`,
  },
  posts: {
    label: 'Making posts and videos', box: 'Posts', the: 'the posts', page: '/ai-marketing', more: 'How we do marketing',
    does: () => 'One idea from you turns into posts, captions and short videos that sound like you.',
    stays: () => 'The opinions, the stories and the final yes.',
    today: k => `Film yourself answering “${k.ask}” in under a minute. Phone camera, window light, no edits. Post it.`,
  },
  bookings: {
    label: 'Bookings and reminders', box: 'Bookings', the: 'the bookings', page: '/ai-automation', more: 'How we automate',
    does: k => `Your ${k.who} pick a time, get a reminder and move it themselves, without calling you.`,
    stays: () => 'Your open hours, and who you squeeze in.',
    today: () => 'Set up one booking link with a free calendar tool. Put it in your Instagram bio and your WhatsApp profile.',
  },
  reports: {
    label: 'Bills, stock and reports', box: 'Reports', the: 'the reports', page: '/custom-ai-products', more: 'How we build dashboards',
    does: () => 'Sales, payments and stock land on one screen that keeps itself up to date.',
    stays: () => 'Deciding what to do about it.',
    today: () => 'Pick the three numbers you would want to see every morning. Write them down by hand for one week. That page is the plan for your dashboard.',
  },
  design: {
    label: 'Fixing my website and designs', box: 'Designs', the: 'the designs', page: '/branding-and-web-design', more: 'How we design brands',
    does: () => 'You get one clear look for everything, and a website built to be easy to change.',
    stays: () => 'Your taste and your story.',
    today: () => 'Show a friend your website or Instagram for five seconds, then hide it. Ask what you sell. If they can’t say, rewrite the top line first.',
  },
};

const STEPS = ['hello', 'name', 'kind', 'picks', 'hours', 'plan'];
const START = 6; // hours a new crate starts with
const blank = () => ({step: 'hello', name: '', kind: 'other', jobs: [], hours: {}});
let state = blank(), scene = null;

const clean = text => text.replace(/\s+/g, ' ').trim();
const hours = n => `${n} ${n === 1 ? 'hour' : 'hours'}`;
const total = () => state.jobs.reduce((sum, id) => sum + state.hours[id], 0);
/** Heaviest first. A tie goes to the one picked first. */
const ranked = () => [...state.jobs].sort((a, b) => state.hours[b] - state.hours[a]);
const listed = items => items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

function show(step, {focus = true} = {}) {
  state.step = step;
  document.querySelectorAll('[data-step]').forEach(s => { s.hidden = s.dataset.step !== step; });
  const at = STEPS.indexOf(step);
  $('back').hidden = at === 0 || step === 'plan';
  $('dots').style.visibility = at === 0 ? 'hidden' : '';
  [...$('dots').children].forEach((dot, i) => dot.classList.toggle('on', i < at));
  if (step === 'hours') drawSliders();
  if (step === 'plan') drawPlan();
  $('card').hidden = true;
  tellScene();
  if (focus) {
    scrollTo(0, 0);
    (step === 'name' && matchMedia('(hover:hover)').matches ? $('name') : document.querySelector(`[data-step=${step}] :is(h1,h2)`)).focus({preventScroll: true});
  }
}

function tellScene() {
  const sum = total(), box = $('load');
  box.hidden = !sum || !['picks', 'hours'].includes(state.step);
  box.firstElementChild.textContent = sum;
  box.lastElementChild.textContent = `${sum === 1 ? 'hour' : 'hours'} a week on your roof`;
  scene?.update({
    step: state.step, sign: clean(state.name) || 'YOU',
    crates: state.jobs.map(id => ({id, text: JOBS[id].box, hours: state.hours[id]})),
    first: ranked()[0],
  });
}

// ---- drawing

$('kinds').innerHTML = Object.entries(KINDS).map(([id, k]) => `<button type="button" data-kind="${id}">${k.label}</button>`).join('');
$('jobs').innerHTML = Object.entries(JOBS).map(([id, j]) => `<label><input type="checkbox" id="job-${id}" value="${id}"> ${j.label}</label>`).join('');

function drawJobs() {
  document.querySelectorAll('#jobs input').forEach(box => {
    box.checked = state.jobs.includes(box.value);
    box.disabled = !box.checked && state.jobs.length === 3;
  });
  $('toHours').disabled = !state.jobs.length;
}

function drawSliders() {
  $('sliders').innerHTML = state.jobs.map(id => `<label for="h-${id}"><span>${JOBS[id].box}</span><output for="h-${id}"></output><input type="range" id="h-${id}" data-job="${id}" min="1" max="20" value="${state.hours[id]}"></label>`).join('');
  document.querySelectorAll('#sliders input').forEach(paintSlider);
}

function paintSlider(input) {
  const n = +input.value, share = (n - 1) / 19;
  input.style.setProperty('--v', `calc(18px + (100% - 36px) * ${share})`);
  input.previousElementSibling.textContent = hours(n);
  input.setAttribute('aria-valuetext', `${hours(n)} a week`);
}

function drawPlan() {
  const [top, ...rest] = ranked(), job = JOBS[top], kind = KINDS[state.kind], h = state.hours[top], days = Math.round(h * 52 / 8);
  $('first').textContent = `Hand over ${job.the} first`;
  $('sum').textContent = `${hours(h)} a week is about ${days} working days a year${rest.length && h > state.hours[rest[0]] ? `. It's the heaviest thing on your roof` : ''}.`;
  $('does').textContent = job.does(kind);
  $('stays').textContent = job.stays(kind);
  $('today').textContent = job.today(kind);
  $('nextRow').hidden = !rest.length;
  $('next').textContent = rest.map(id => `${JOBS[id].box}, ${hours(state.hours[id])}`).join('. ') + (rest.length ? '. Leave them until the first one is working.' : '');
  $('more').textContent = job.more;
  $('more').href = SITE + job.page;
  const name = clean(state.name);
  $('send').href = `https://wa.me/${PHONE}?text=${encodeURIComponent([
    'Hi Nexlevr! I just used Find Your Lever.',
    '',
    ...(name ? [`Business: ${name}`] : []),
    `What I run: ${kind.label}`,
    `What eats my week: ${ranked().map(id => `${JOBS[id].box} (${hours(state.hours[id])})`).join(', ')}`,
    '',
    `I'd like to hand over ${job.the} first. Can we talk?`,
  ].join('\n'))}`;
}

// ---- listening

document.querySelector('[data-next]').onclick = () => show('name');
$('back').onclick = () => show(STEPS[STEPS.indexOf(state.step) - 1]);
$('name').oninput = event => { state.name = event.target.value; tellScene(); };
$('nameForm').onsubmit = event => { event.preventDefault(); show('kind'); };
$('skip').onclick = () => { state.name = $('name').value = ''; show('kind'); };
$('kinds').onclick = event => { const id = event.target.dataset.kind; if (id) { state.kind = id; show('picks'); } };
$('jobs').onchange = ({target}) => {
  if (target.checked) { state.jobs.push(target.value); state.hours[target.value] ??= START; }
  else state.jobs = state.jobs.filter(id => id !== target.value);
  drawJobs();
  tellScene();
};
$('toHours').onclick = () => show('hours');
$('sliders').oninput = ({target}) => { state.hours[target.dataset.job] = +target.value; paintSlider(target); tellScene(); };

$('pull').onclick = async () => {
  const button = $('pull'), first = JOBS[ranked()[0]];
  button.disabled = $('back').hidden = $('load').hidden = true;
  document.querySelectorAll('#sliders input').forEach(input => { input.disabled = true; });
  // The answer never waits long for the show, even on a slow phone.
  await Promise.race([scene?.pull(ranked()[0]), new Promise(done => setTimeout(done, 5000))]);
  button.disabled = false;
  show('plan');
  $('live').textContent = `The lever is pulled. ${first.box} came off the roof.`;
};
$('edit').onclick = () => show('hours');
$('again').onclick = () => { state = blank(); $('name').value = ''; drawJobs(); show('hello'); };

$('shot').onclick = async () => {
  const name = clean(state.name), job = JOBS[ranked()[0]], img = $('card').querySelector('img');
  img.src = await scene.card({headline: `${name || 'I'} ${name ? 'is' : 'am'} handing over ${job.the}.`, line: 'What’s on your roof?'});
  $('save').href = img.src;
  img.alt = `The shop${name ? ` called ${name}` : ''} with the Nexlevr robot. ${name || 'I'} ${name ? 'is' : 'am'} handing over ${job.the}.`;
  $('card').hidden = false;
  $('card').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center'});
};

// ---- start

drawJobs();
show('hello', {focus: false});

import('./scene.js')
  .then(module => module.createScene($('view'), share => { $('wait').lastElementChild.textContent = `${Math.round(share * 100)}%`; }))
  .then(made => { scene = made; tellScene(); document.documentElement.classList.add('on'); })
  .catch(error => { console.warn('No 3D here, carrying on without it.', error); document.documentElement.classList.add('flat'); $('shot').hidden = true; })
  .finally(() => { document.documentElement.dataset.ready = '1'; });
