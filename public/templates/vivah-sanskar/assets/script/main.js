(function () {
	'use strict';
	const scriptSrc = document.currentScript && document.currentScript.src;
	const imageBase = scriptSrc ? new URL('../images/', scriptSrc).href : 'assets/images/';
	
	var percentEl = document.getElementById('im-preview-loader-percent');
	var ringEl = document.getElementById('im-preview-loader-ring');
	var loader = document.getElementById('im-preview-loader');
	if (!percentEl || !loader) { return; }

	var RING_CIRCUMFERENCE = 339.292;
	var percent = 0;
	var CAP = 90;

	function setProgress(value) {
		percentEl.textContent = Math.floor(value) + '%';
		if (ringEl) {
			ringEl.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - value / 100));
		}
	}

	var timer = window.setInterval(function () {
		if (percent >= CAP) { return; }
		percent += (CAP - percent) * 0.1 + 1;
		if (percent > CAP) { percent = CAP; }
		setProgress(percent);
	}, 200);

	function completeLoader() {
		window.clearInterval(timer);
		setProgress(100);
		window.setTimeout(function () {
			loader.classList.add('is-hidden');
			window.setTimeout(function () {
				loader.remove();
			}, 400);
		}, 250);
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', completeLoader);
	} else {
		completeLoader();
	}
})();
