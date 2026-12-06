// "Plan your project": clients pick what they need and get a price range and timeline,
// then send the job sheet with their name and contact through Netlify Forms (form
// "project-enquiry" in index.html). Submissions land under Forms in the Netlify dashboard.
// Or they open a WhatsApp chat with the job sheet already written out.
//
// RATES: every number on the tool comes from here. Change any of them and the tool updates;
// nothing else needs editing. Prices are in naira, `weeks` is [fastest, slowest].
//
// Checked December 2026 against published Nigerian price guides, set at the freelance end
// (below Lagos agency rates). The guides are mostly vendors' own blogs, so they're a sanity
// check, not a market survey:
//   apps     ₦300k–₦20M+, hybrid/Flutter ₦600k–₦10M (sigosoft.com, rightclickng.com)
//   website  ₦250k–₦600k typical small business (connectnigeria.com, naijatechguide.com)
//   store    ₦450k–₦1.5M (connectnigeria.com, hostinger.com/ng)
//   logo     ₦100k–₦300k agency, ₦50k–₦200k freelance; identity ₦300k–₦600k (kolonell.com)
//   care     ₦80k–₦700k a year small sites, ₦150k+/month Lagos agencies (connectnigeria.com, kolonell.com)
// No reliable source for web apps or SEO packages: those are set by scope.

const RATES = {
    services: [
        { id: 'app', name: 'Mobile app', note: 'Android, or Android and iPhone, built in Flutter', price: [800000, 3000000], weeks: [6, 12] },
        { id: 'webapp', name: 'Web app or dashboard', note: 'Logins, data and live updates in the browser', price: [600000, 2000000], weeks: [4, 8] },
        { id: 'site', name: 'Business website', note: 'Up to about five pages, phone-first', price: [200000, 500000], weeks: [1, 3] },
        { id: 'store', name: 'Online store', note: 'Products, cart, orders and payments', price: [450000, 1200000], weeks: [3, 6] },
        { id: 'logo', name: 'Logo', note: 'A mark and wordmark, with files for every use', price: [60000, 180000], weeks: [1, 1] },
        { id: 'brand', name: 'Full brand identity', note: 'Logo, colours, type and a small brand kit', price: [200000, 500000], weeks: [2, 3] },
        { id: 'seo', name: 'SEO and launch', note: 'Search Console, sitemap, link previews', price: [50000, 150000], weeks: [1, 1] },
    ],
    // `for` lists the services an extra applies to
    extras: [
        { id: 'figma', name: 'Designed in Figma first', price: [100000, 300000], weeks: [1, 2], for: ['app', 'webapp', 'site', 'store'] },
        { id: 'accounts', name: 'User accounts and sign-in', price: [80000, 200000], weeks: [0, 1], for: ['app', 'webapp', 'site', 'store'] },
        { id: 'payments', name: 'Online payments (Paystack or Flutterwave)', price: [100000, 250000], weeks: [1, 1], for: ['app', 'webapp', 'site', 'store'] },
        { id: 'admin', name: 'Admin dashboard', price: [150000, 400000], weeks: [1, 2], for: ['app', 'webapp', 'site', 'store'] },
        { id: 'push', name: 'Push notifications', price: [60000, 150000], weeks: [0, 1], for: ['app'] },
    ],
    rush: { markup: 0.3, timeScale: 0.7 }, // +30% to finish in about 70% of the time
    care: { price: [40000, 100000] }, // per month, after launch
};

const EMAIL = 'sobukonlaolatunbosun1@gmail.com';
const WHATSAPP = '2348059625307'; // international format, no + or leading 0

const naira = (n) => {
    if (n >= 1e6) return `₦${(n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 1).replace(/\.0$/, '')}M`;
    return `₦${Math.round(n / 1000)}k`;
};
const range = ([a, b]) => (a === b ? naira(a) : `${naira(a)} – ${naira(b)}`);
const weeksText = ([a, b]) => {
    const unit = (n) => (n === 1 ? 'week' : 'weeks');
    return a === b ? `about ${a} ${unit(a)}` : `about ${a}–${b} ${unit(b)}`;
};

function el(tag, attrs = {}, ...kids) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else node.setAttribute(k, v);
    });
    kids.flat().forEach((k) => k && node.append(k));
    return node;
}

function option(type, name, item, sub) {
    const input = el('input', { type, name, value: item.id, class: 'plan-input' });
    return el('label', { class: 'plan-opt' },
        input,
        el('span', { class: 'plan-opt-box', 'aria-hidden': 'true' }),
        el('span', { class: 'plan-opt-body' },
            el('span', { class: 'plan-opt-name', text: item.name }),
            sub ? el('span', { class: 'plan-opt-note', text: sub }) : null
        ),
        el('span', { class: 'plan-opt-price', text: `from ${naira(item.price[0])}` })
    );
}

export function initPlanner() {
    const root = document.getElementById('planner');
    if (!root) return;

    const servicesBox = root.querySelector('[data-plan="services"]');
    const extrasBox = root.querySelector('[data-plan="extras"]');
    const extrasGroup = root.querySelector('[data-plan="extras-group"]');
    const lines = root.querySelector('[data-plan="lines"]');
    const totalEl = root.querySelector('[data-plan="total"]');
    const timeEl = root.querySelector('[data-plan="time"]');
    const careEl = root.querySelector('[data-plan="care"]');
    const waLink = root.querySelector('[data-plan="whatsapp"]');
    const form = root.querySelector('[data-plan="form"]');
    const jobField = root.querySelector('[data-plan="job"]');
    const sendBtn = root.querySelector('[data-plan="send"]');
    const errorEl = root.querySelector('[data-plan="error"]');
    const sent = root.querySelector('[data-plan="sent"]');
    const copyBtn = root.querySelector('[data-plan="copy"]');
    const empty = root.querySelector('[data-plan="empty"]');
    const result = root.querySelector('[data-plan="result"]');
    const peek = document.querySelector('[data-plan="peek"]');
    const peekTotal = peek.querySelector('[data-plan="peek-total"]');

    RATES.services.forEach((s) => servicesBox.append(option('checkbox', 'service', s, s.note)));
    RATES.extras.forEach((x) => extrasBox.append(option('checkbox', 'extra', x)));
    root.querySelector('[data-plan="care-price"]').textContent = `${range(RATES.care.price)} a month`;

    let summary = '';

    // Carries over anything already typed under "About your project"
    function syncWhatsApp() {
        const text = `${summary.trimEnd()}\n${form.elements.message.value.trim()}`;
        waLink.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
    }

    function update(e) {
        // Typing in the send form isn't a change to the plan
        if (e && form.contains(e.target)) return;
        // A changed plan is a new job sheet: bring the form back so it can be sent too
        form.hidden = false;
        sent.hidden = true;
        errorEl.hidden = true;
        const picked = RATES.services.filter((s) => root.querySelector(`input[name="service"][value="${s.id}"]`).checked);
        const ids = picked.map((s) => s.id);

        // Extras only make sense for some services: hide the rest and untick them
        let anyExtra = false;
        RATES.extras.forEach((x) => {
            const input = root.querySelector(`input[name="extra"][value="${x.id}"]`);
            const fits = x.for.some((id) => ids.includes(id));
            input.closest('.plan-opt').hidden = !fits;
            if (!fits) input.checked = false;
            anyExtra ||= fits;
        });
        extrasGroup.hidden = !anyExtra;

        const extras = RATES.extras.filter((x) => root.querySelector(`input[name="extra"][value="${x.id}"]`).checked);
        const rush = root.querySelector('input[name="pace"]:checked').value === 'rush';
        const care = root.querySelector('input[name="care"]').checked;

        empty.hidden = picked.length > 0;
        result.hidden = picked.length === 0;
        peek.hidden = picked.length === 0;
        if (!picked.length) return;

        let low = 0;
        let high = 0;
        lines.replaceChildren();
        const text = [];
        const add = (label, [a, b]) => {
            low += a;
            high += b;
            lines.append(el('li', {}, el('span', { text: label }), el('span', { text: range([a, b]) })));
            text.push(`- ${label}: ${range([a, b])}`);
        };
        picked.forEach((s) => add(s.name, s.price));
        extras.forEach((x) => add(x.name, x.price));

        if (rush) {
            const round10k = (n) => Math.round(n / 10000) * 10000;
            const extra = [round10k(low * RATES.rush.markup), round10k(high * RATES.rush.markup)];
            add(`Rush delivery (+${Math.round(RATES.rush.markup * 100)}%)`, extra);
        }

        // Timeline: the longest build sets the pace; the rest overlaps with it about halfway
        const builds = picked.map((s) => s.weeks).sort((p, q) => q[1] - p[1]);
        const extraWeeks = extras.reduce(([a, b], x) => [a + x.weeks[0], b + x.weeks[1]], [0, 0]);
        let wk = builds.reduce(([a, b], w, i) => (i === 0 ? [w[0], w[1]] : [a + w[0] * 0.5, b + w[1] * 0.5]), [0, 0]);
        wk = [wk[0] + extraWeeks[0], wk[1] + extraWeeks[1]];
        if (rush) wk = wk.map((w) => w * RATES.rush.timeScale);
        wk = [Math.max(1, Math.round(wk[0])), Math.max(1, Math.round(wk[1]))];

        totalEl.textContent = range([low, high]);
        peekTotal.textContent = range([low, high]);
        timeEl.textContent = weeksText(wk);
        careEl.hidden = !care;
        careEl.textContent = care ? `Plus care after launch: ${range(RATES.care.price)} a month` : '';

        summary = [
            'Hi Ayomide,',
            '',
            "I used the planner on your portfolio. Here's what I'm looking for:",
            '',
            ...text,
            '',
            `Estimate: ${range([low, high])}`,
            `Timeline: ${weeksText(wk)}${rush ? ' (rush)' : ''}`,
            care ? `Care after launch: ${range(RATES.care.price)} a month` : null,
            '',
            'About my project:',
            '',
            '',
        ].filter((l) => l !== null).join('\n');

        jobField.value = [
            ...text,
            `Estimate: ${range([low, high])}`,
            `Timeline: ${weeksText(wk)}${rush ? ' (rush)' : ''}`,
            care ? `Care after launch: ${range(RATES.care.price)} a month` : null,
        ].filter((l) => l !== null).join('\n');
        syncWhatsApp();
    }

    root.addEventListener('change', update);
    form.addEventListener('input', syncWhatsApp);
    update();

    // On phones the sheet is below the options: keep the total pinned while the options are
    // on screen, and tuck it away once the sheet itself is visible
    if ('IntersectionObserver' in window) {
        const sheet = root.querySelector('.plan-sheet');
        let formIn = false;
        let sheetIn = false;
        const sync = () => peek.classList.toggle('is-away', !formIn || sheetIn);
        new IntersectionObserver(([e]) => { formIn = e.isIntersecting; sync(); }).observe(root.querySelector('.plan-pick'));
        new IntersectionObserver(([e]) => { sheetIn = e.isIntersecting; sync(); }, { threshold: 0.35 }).observe(sheet);
        sync();
    }

    // Posted in the background so the page stays put; Netlify reads the form-encoded body
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!form.reportValidity()) return;
        const label = sendBtn.querySelector('span');
        sendBtn.disabled = true;
        label.textContent = 'Sending…';
        errorEl.hidden = true;
        try {
            const res = await fetch('/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams(new FormData(form)).toString(),
            });
            if (!res.ok) throw new Error(res.status);
            const contact = form.elements.contact.value.trim();
            sent.querySelector('[data-plan="sent-note"]').textContent =
                `I've got your job sheet and I'll get back to you at ${contact}.`;
            form.hidden = true;
            sent.hidden = false;
            sent.focus();
        } catch {
            errorEl.replaceChildren(
                "That didn't go through. Send it on ",
                el('a', { href: waLink.href, target: '_blank', rel: 'noopener', text: 'WhatsApp' }),
                ' instead, or copy it and email ',
                el('a', { href: `mailto:${EMAIL}`, text: EMAIL }),
                '.'
            );
            errorEl.hidden = false;
        } finally {
            sendBtn.disabled = false;
            label.textContent = 'Send to Ayomide';
        }
    });

    copyBtn.addEventListener('click', async () => {
        const label = copyBtn.querySelector('span');
        try {
            await navigator.clipboard.writeText(summary);
            label.textContent = 'Copied';
        } catch {
            label.textContent = 'Copy failed';
        }
        setTimeout(() => (label.textContent = 'Copy instead'), 2000);
    });
}
