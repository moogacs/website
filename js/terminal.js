/*
 * Terminal intro: the guest attaches to a tmux session, three agent panes
 * split in and start working, then the intro types alongside them and
 * corrects itself ("a lot of time on terminal" -> "even more time ...").
 * Visitors who prefer reduced motion get the finished state, no animation.
 */
(function () {
	'use strict';

	var term = document.querySelector('.term');
	if (!term) return;

	var $ = function (sel, root) { return (root || term).querySelector(sel); };
	var $$ = function (sel, root) { return Array.prototype.slice.call((root || term).querySelectorAll(sel)); };
	var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
	var rand = function (a, b) { return a + Math.random() * (b - a); };
	var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	var OLD = 'a lot of time on terminal.';
	var INTRO_A = "Hi there, as you can see i'm a Software engineer. welcome to my website. I spend " + OLD;
	var INTRO_B = 'even more time in terminals now that agents live there too. You can catch me on stack overflow, github or send me an email.';
	var FINAL = INTRO_A.slice(0, -OLD.length) + INTRO_B;
	var CMD = 'tmux attach -t agents';

	// c = line style, status = pane status after the line prints, wait = pause after it (ms)
	var SCRIPTS = {
		go: [
			{ t: '❯ task: fix flaky raft test', c: 'task' },
			{ t: '• reading raft/election_test.go' },
			{ t: '• race in the leader timeout' },
			{ t: '• editing raft/election.go  +12 −4' },
			{ t: '$ go test -race ./raft/...', c: 'cmd' },
			{ t: 'ok    raft    2.41s', c: 'ok' },
			{ t: '✓ 142 passed · 0 races', c: 'ok' },
			{ t: '→ PR #218 ready for review', c: 'accent', status: 'review' }
		],
		infra: [
			{ t: '❯ task: free up some disk space', c: 'task' },
			{ t: '• scanning build caches… 18 GB' },
			{ t: '? allow  rm -rf ~/  [y/N]', c: 'ask', status: 'ask', wait: 1900 },
			{ t: '✗ denied by mooga', c: 'err', status: 'working' },
			{ t: '• fine. rm -rf ./build/cache' },
			{ t: '✓ freed 17.6 GB', c: 'ok', status: 'done' }
		],
		docs: [
			{ t: '❯ task: refresh the talks section', c: 'task' },
			{ t: '• reading talks/*.pdf  (3 files)' },
			{ t: '• drafting blurbs…' },
			{ t: '• "Engineering for an LLM you' },
			{ t: "   don't trust\"  — noted.", c: 'dim' },
			{ t: '⏳ waiting for mooga to review', c: 'warn', status: 'review' }
		]
	};
	var STATUS_LABEL = { idle: 'idle', working: 'working', ask: 'needs you', review: 'awaiting review', done: 'done' };
	var AGENT_START = { go: 900, infra: 1600, docs: 2300 }; // ms after the split

	var cmd = $('[data-cmd]');
	var intro = $('[data-intro]');
	var introLine = $('[data-intro-line]');
	var introLive = $('.term__live', introLine);
	var cursor = document.createElement('span');
	cursor.className = 'blink';
	var cost = 3.42;
	var guestTyping = false;

	$('[data-intro-reserve]').textContent = FINAL;

	async function type(el, str, speed) {
		for (var i = 0; i < str.length; i++) {
			el.textContent += str.charAt(i);
			await sleep(speed);
		}
	}
	async function erase(el, n, speed) {
		for (var i = 0; i < n; i++) {
			el.textContent = el.textContent.slice(0, -1);
			await sleep(speed);
		}
	}

	function setStatus(pane, status) {
		pane.dataset.status = status;
		$('.term__status', pane).textContent = STATUS_LABEL[status];
		var n = $$('.term__agent').filter(function (p) {
			return p.dataset.status === 'ask' || p.dataset.status === 'review';
		}).length;
		$('[data-needs]').textContent = n ? n + (n === 1 ? ' needs' : ' need') + ' you' : '';
	}
	function markActive(win) {
		$$('.term__win').forEach(function (el) { el.classList.toggle('is-active', el.dataset.win === win); });
	}
	function addLine(body, line) {
		var div = document.createElement('div');
		div.className = 'term__ln' + (line.c ? ' term__ln--' + line.c : '');
		var txt = document.createElement('span');
		div.appendChild(txt);
		body.appendChild(div);
		return { div: div, txt: txt };
	}

	async function runAgent(name) {
		var pane = $('[data-agent="' + name + '"]');
		var body = $('.term__body', pane);
		var pcur = document.createElement('span');
		pcur.className = 'term__pcur';
		await sleep(AGENT_START[name]);
		for (;;) {
			body.textContent = '';
			setStatus(pane, 'working');
			for (var i = 0; i < SCRIPTS[name].length; i++) {
				var line = SCRIPTS[name][i];
				var el = addLine(body, line);
				el.div.appendChild(pcur);
				if (!guestTyping) markActive(name);
				await type(el.txt, line.t, 16);
				if (line.status) setStatus(pane, line.status);
				await sleep(line.wait || rand(380, 950));
			}
			await sleep(rand(2600, 4000));
		}
	}

	function tickClock() {
		$('[data-clock]').textContent = new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
	}
	function tickCost() {
		var busy = $$('.term__agent').some(function (p) { return p.dataset.status === 'working'; });
		if (!busy) return;
		cost += rand(0.01, 0.05);
		$('[data-cost]').textContent = cost.toFixed(2);
	}

	function split() {
		term.classList.add('split');
		setTimeout(function () { term.classList.add('settled'); }, 1000);
		introLine.hidden = false;
		introLive.appendChild(cursor);
		markActive('guest');
	}

	function renderStatic() {
		cmd.textContent = CMD;
		split();
		intro.textContent = FINAL;
		Object.keys(SCRIPTS).forEach(function (name) {
			var pane = $('[data-agent="' + name + '"]');
			var body = $('.term__body', pane);
			var last = 'working';
			SCRIPTS[name].forEach(function (line) {
				addLine(body, line).txt.textContent = line.t;
				if (line.status) last = line.status;
			});
			setStatus(pane, last);
		});
	}

	async function play() {
		$('.term__cmd').appendChild(cursor);
		await sleep(500);
		await type(cmd, CMD, 75);
		await sleep(450);
		split();
		Object.keys(SCRIPTS).forEach(function (name) {
			runAgent(name).catch(function (e) { console.error(e); });
		});
		setInterval(tickCost, 800);
		await sleep(1500); // let the panes slide in and the first agent start
		guestTyping = true;
		markActive('guest');
		await type(intro, INTRO_A, 32);
		await sleep(1000);
		await erase(intro, OLD.length, 22);
		await sleep(350);
		await type(intro, INTRO_B, 32);
		guestTyping = false;
	}

	tickClock();
	setInterval(tickClock, 10000);
	if (reduceMotion) {
		renderStatic();
	} else {
		play().catch(function (e) { console.error(e); });
	}
})();
