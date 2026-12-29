'use strict';
'require dom';
'require poll';
'require view';
'require xpon.rpc as xpon';

var OAM_STATES = {
	0: { label: 'Fault', cls: 'err' },
	1: { label: 'Active Send Local', cls: 'warn' },
	2: { label: 'Passive Wait', cls: 'warn' },
	3: { label: 'Send Local/Remote', cls: 'warn' },
	4: { label: 'Local/Remote OK', cls: 'warn' },
	5: { label: 'Operational', cls: 'ok' }
};

var PLOAM_STATES = {
	1: 'O1 · Initial',
	2: 'O2 · Standby',
	3: 'O3 · Serial Number',
	4: 'O4 · Ranging',
	5: 'O5 · Operation',
	6: 'O6 · Popup',
	7: 'O7 · Emergency Stop'
};

var CSS = [
	'.xpon-dash{display:flex;flex-direction:column;gap:14px;margin-top:8px}',
	'.xpon-card{border:1px solid rgba(128,128,128,.24);border-radius:10px;background:rgba(128,128,128,.04);padding:14px 16px;box-sizing:border-box}',
	'.xpon-hero{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;border-left:4px solid #64748b}',
	'.xpon-hero.ok{border-left-color:#16a34a;background:rgba(22,163,74,.07)}',
	'.xpon-hero.warn{border-left-color:#d97706;background:rgba(217,119,6,.08)}',
	'.xpon-hero.err{border-left-color:#dc2626;background:rgba(220,38,38,.08)}',
	'.xpon-hero-main{display:flex;align-items:center;gap:12px;min-width:220px}',
	'.xpon-dot{width:12px;height:12px;border-radius:50%;background:#64748b;flex-shrink:0}',
	'.xpon-dot.ok{background:#16a34a;box-shadow:0 0 0 4px rgba(22,163,74,.2);animation:xpon-pulse 2.4s infinite}',
	'.xpon-dot.warn{background:#d97706;box-shadow:0 0 0 4px rgba(217,119,6,.2)}',
	'.xpon-dot.err{background:#dc2626;box-shadow:0 0 0 4px rgba(220,38,38,.2)}',
	'@keyframes xpon-pulse{0%,100%{box-shadow:0 0 0 3px rgba(22,163,74,.18)}50%{box-shadow:0 0 0 7px rgba(22,163,74,.06)}}',
	'.xpon-hero-title{font-size:1.2rem;font-weight:700;line-height:1.2;margin:0}',
	'.xpon-hero-sub{font-size:.85rem;opacity:.76;margin-top:2px}',
	'.xpon-pills{display:flex;flex-wrap:wrap;align-items:center;gap:6px}',
	'.xpon-pill{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;font-size:.76rem;font-weight:600;letter-spacing:.01em;border:1px solid rgba(128,128,128,.25);background:rgba(128,128,128,.1);white-space:nowrap}',
	'.xpon-pill.ok{color:#15803d;border-color:rgba(22,163,74,.35);background:rgba(22,163,74,.14)}',
	'.xpon-pill.warn{color:#b45309;border-color:rgba(217,119,6,.38);background:rgba(217,119,6,.14)}',
	'.xpon-pill.err{color:#b91c1c;border-color:rgba(220,38,38,.38);background:rgba(220,38,38,.14)}',
	'.xpon-pill.muted{opacity:.72}',
	'.xpon-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}',
	'.xpon-kpi{display:flex;flex-direction:column;gap:6px}',
	'.xpon-kpi-head{display:flex;align-items:center;justify-content:space-between;gap:8px}',
	'.xpon-kpi-lbl{font-size:.74rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;opacity:.68}',
	'.xpon-kpi-val{font-size:1.45rem;font-weight:700;line-height:1.1;font-variant-numeric:tabular-nums}',
	'.xpon-kpi-unit{font-size:.82rem;font-weight:600;opacity:.7;margin-left:3px}',
	'.xpon-kpi-sub{font-size:.78rem;opacity:.72;min-height:1.1em;font-variant-numeric:tabular-nums}',
	'.xpon-bar{position:relative;height:6px;border-radius:999px;background:rgba(128,128,128,.2);overflow:visible;margin-top:2px}',
	'.xpon-bar-fill{height:100%;border-radius:999px;transition:width .35s ease}',
	'.xpon-bar-fill.ok{background:#16a34a}',
	'.xpon-bar-fill.warn{background:#d97706}',
	'.xpon-bar-fill.err{background:#dc2626}',
	'.xpon-bar-fill.muted{background:#64748b}',
	'.xpon-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px}',
	'.xpon-sec-title{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:.96rem;font-weight:700;margin:0 0 10px 0;padding-bottom:6px;border-bottom:1px solid rgba(128,128,128,.18)}',
	'.xpon-kv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 16px;margin-bottom:10px}',
	'.xpon-kv-item{display:flex;flex-direction:column;gap:2px;min-width:0}',
	'.xpon-kv-k{font-size:.72rem;text-transform:uppercase;letter-spacing:.04em;opacity:.64;font-weight:600}',
	'.xpon-kv-v{font-size:.92rem;font-weight:600;word-break:break-word;font-variant-numeric:tabular-nums}',
	'.xpon-counters{display:grid;grid-template-columns:repeat(auto-fit,minmax(78px,1fr));gap:8px;margin-top:8px}',
	'.xpon-cnt{border:1px solid rgba(128,128,128,.18);border-radius:8px;padding:7px 9px;background:rgba(128,128,128,.04);text-align:center}',
	'.xpon-cnt.bad{border-color:rgba(220,38,38,.4);background:rgba(220,38,38,.09)}',
	'.xpon-cnt-v{font-size:1.02rem;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.15}',
	'.xpon-cnt.bad .xpon-cnt-v{color:#dc2626}',
	'.xpon-cnt-k{font-size:.69rem;text-transform:uppercase;letter-spacing:.04em;opacity:.66;margin-top:2px}',
	'.xpon-tbl-wrap{overflow-x:auto;margin-top:10px}',
	'.xpon-tbl{width:100%;border-collapse:collapse;font-size:.84rem;font-variant-numeric:tabular-nums}',
	'.xpon-tbl th{font-size:.71rem;text-transform:uppercase;letter-spacing:.04em;opacity:.66;text-align:left;padding:5px 8px;border-bottom:1px solid rgba(128,128,128,.2)}',
	'.xpon-tbl td{padding:6px 8px;border-bottom:1px solid rgba(128,128,128,.12);white-space:nowrap}',
	'.xpon-tbl tr:last-child td{border-bottom:none}',
	'.xpon-mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.82rem}',
	'.xpon-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:.78rem;opacity:.76;padding:2px 2px 0}',
	'@media (prefers-color-scheme:dark){',
	'.xpon-pill.ok{color:#4ade80}',
	'.xpon-pill.warn{color:#fbbf24}',
	'.xpon-pill.err{color:#f87171}',
	'.xpon-cnt.bad .xpon-cnt-v{color:#f87171}',
	'}',
	'[data-darkmode="true"] .xpon-pill.ok{color:#4ade80}',
	'[data-darkmode="true"] .xpon-pill.warn{color:#fbbf24}',
	'[data-darkmode="true"] .xpon-pill.err{color:#f87171}',
	'[data-darkmode="true"] .xpon-cnt.bad .xpon-cnt-v{color:#f87171}',
	'@media (max-width:520px){.xpon-kv{grid-template-columns:1fr}.xpon-kpi-val{font-size:1.3rem}}'
].join('\n');

function ensureCss() {
	if (!document.getElementById('xpon-status-style')) {
		var s = document.createElement('style');
		s.id = 'xpon-status-style';
		s.textContent = CSS;
		document.head.appendChild(s);
	}
}

function nwToDbm(nw) {
	if (nw == null || nw <= 0) return null;
	return 10 * Math.log(nw / 1e6) / Math.LN10;
}

function clampPct(val, min, max) {
	if (val == null || isNaN(val)) return 0;
	var p = ((val - min) / (max - min)) * 100;
	return Math.max(2, Math.min(100, p));
}

function num(v) {
	var n = Number(v);
	return isNaN(n) ? 0 : n;
}

function fmtInt(v) {
	if (v == null || v === '') return '-';
	var n = Number(v);
	return isNaN(n) ? String(v) : n.toLocaleString();
}

function fmtHex16(v) {
	if (v == null) return '-';
	return '0x' + ('0000' + num(v).toString(16)).slice(-4);
}

function pill(text, cls) {
	return E('span', { 'class': 'xpon-pill' + (cls ? ' ' + cls : '') }, text);
}

function kpiCard(title, badgeText, badgeCls, value, unit, sub, pct, barCls) {
	return E('div', { 'class': 'xpon-card xpon-kpi' }, [
		E('div', { 'class': 'xpon-kpi-head' }, [
			E('span', { 'class': 'xpon-kpi-lbl' }, title),
			badgeText ? pill(badgeText, badgeCls) : ''
		]),
		E('div', { 'class': 'xpon-kpi-val' }, [
			value,
			unit ? E('span', { 'class': 'xpon-kpi-unit' }, unit) : ''
		]),
		E('div', { 'class': 'xpon-bar' }, [
			E('div', {
				'class': 'xpon-bar-fill ' + (barCls || 'muted'),
				'style': 'width:' + (pct != null ? pct.toFixed(1) : '0') + '%'
			})
		]),
		E('div', { 'class': 'xpon-kpi-sub' }, sub || '')
	]);
}

function kvItem(label, value, mono) {
	return E('div', { 'class': 'xpon-kv-item' }, [
		E('span', { 'class': 'xpon-kv-k' }, label),
		E('span', { 'class': 'xpon-kv-v' + (mono ? ' xpon-mono' : '') },
			(value == null || value === '') ? '-' : value)
	]);
}

function counterTile(label, value, warnNonZero) {
	var bad = warnNonZero && num(value) > 0;
	return E('div', { 'class': 'xpon-cnt' + (bad ? ' bad' : '') }, [
		E('div', { 'class': 'xpon-cnt-v' }, fmtInt(value)),
		E('div', { 'class': 'xpon-cnt-k' }, label)
	]);
}

function modeSpeedText(dev) {
	if (!dev || !Array.isArray(dev.available_modes)) return null;
	var match = dev.available_modes.find(function(m) { return m.tech === dev.tech; });
	if (!match) return null;
	if (match.rx_rate_mbps && match.tx_rate_mbps)
		return match.rx_rate_mbps + ' / ' + match.tx_rate_mbps + ' Mbps';
	return null;
}

return view.extend({
	load: function() {
		return Promise.all([
			xpon.devGet().catch(function() { return {}; }),
			xpon.status().catch(function() { return {}; }),
			xpon.telemetry().catch(function() { return {}; }),
			xpon.oamStatus().catch(function() { return {}; }),
			xpon.omciStatus().catch(function() { return {}; }),
			xpon.hwStatus().catch(function() { return {}; }),
			xpon.links().catch(function() { return []; }),
			xpon.ploamStatus().catch(function() { return {}; })
		]);
	},

	renderContent: function(data) {
		var dev = data[0] || {};
		var st = data[1] || {};
		var tel = data[2] || {};
		/* Keep last good telemetry across transient I2C ETIMEDOUT polls (up to 3 misses / 15s) */
		if (tel.dev_id != null && tel.valid != null) {
			this._lastTel = tel;
			this._telMiss = 0;
		} else if (this._lastTel && (this._telMiss || 0) < 3) {
			this._telMiss = (this._telMiss || 0) + 1;
			tel = this._lastTel;
		} else {
			this._lastTel = null;
			this._telMiss = 0;
		}
		var oam = data[3] || {};
		var omci = data[4] || {};
		var hw = data[5] || {};
		var links = Array.isArray(data[6]) ? data[6] : [];
		var ploam = data[7] || {};

		var tech = (dev.tech_name || st.tech_name || 'unknown').toLowerCase();
		var isEpon = (tech === 'epon' || tech === 'xepon' || tech === '25gepon' || tech === '50gepon');
		var techUpper = tech.toUpperCase();
		var regName = (st.registration_name || 'unknown').toLowerCase();
		var hasSignal = !!st.signal_detect && !st.los && !tel.los;
		var hasFault = !!tel.tx_fault || !!tel.rogue_onu;

		var heroCls = 'muted';
		var heroTitle = techUpper + ' ' + (st.registration_name ? st.registration_name.charAt(0).toUpperCase() + st.registration_name.slice(1) : 'Unknown');
		if (hasFault) {
			heroCls = 'err';
			heroTitle = techUpper + ' Fault Detected';
		} else if (!st.carrier && !hasSignal) {
			heroCls = 'err';
			heroTitle = techUpper + ' No Signal (LOS)';
		} else if (regName === 'operational' && st.carrier) {
			heroCls = 'ok';
		} else if (hasSignal || regName === 'discovery' || regName === 'ranging' || regName === 'registering') {
			heroCls = 'warn';
		}

		var subParts = [];
		if (dev.netdev || st.netdev) subParts.push(dev.netdev || st.netdev);
		if (dev.name) subParts.push(dev.name);
		if (dev.onu_type_name) subParts.push(dev.onu_type_name.toUpperCase());
		var spd = modeSpeedText(dev);
		if (spd) subParts.push(spd);

		var pills = [
			pill(st.carrier ? 'Carrier UP' : 'Carrier Down', st.carrier ? 'ok' : 'err'),
			pill(hasSignal ? 'Signal OK' : 'LOS', hasSignal ? 'ok' : 'err')
		];
		if (isEpon) {
			var oamInfo = OAM_STATES[oam.oam_state] || { label: 'State ' + oam.oam_state, cls: 'muted' };
			pills.push(pill('OAM: ' + oamInfo.label, oamInfo.cls));
			if (oam.ext_name && oam.ext_name !== 'none')
				pills.push(pill(oam.ext_name.toUpperCase() + ' Ext', 'ok'));
		} else {
			pills.push(pill(omci.operational ? 'OMCI Operational' : 'OMCI Down', omci.operational ? 'ok' : 'warn'));
		}
		if (tel.rogue_onu) pills.push(pill('Rogue ONU', 'err'));
		else if (tel.tx_fault) pills.push(pill('TX Fault', 'err'));
		else pills.push(pill('TX Healthy', 'ok'));

		var hero = E('div', { 'class': 'xpon-card xpon-hero ' + heroCls }, [
			E('div', { 'class': 'xpon-hero-main' }, [
				E('span', { 'class': 'xpon-dot ' + heroCls }),
				E('div', {}, [
					E('div', { 'class': 'xpon-hero-title' }, heroTitle),
					E('div', { 'class': 'xpon-hero-sub' }, subParts.join(' · ') || 'Waiting for xPON device...')
				])
			]),
			E('div', { 'class': 'xpon-pills' }, pills)
		]);

		// Optical KPI Cards
		var rxDbm = nwToDbm(tel.rx_power_nw);
		var rxBadge = 'No Signal', rxCls = 'err', rxPct = 0;
		if (rxDbm != null) {
			rxPct = clampPct(rxDbm, -35, -8);
			if (rxDbm >= -27 && rxDbm <= -8) { rxBadge = 'Good'; rxCls = 'ok'; }
			else if (rxDbm >= -30 && rxDbm < -27) { rxBadge = 'Low'; rxCls = 'warn'; }
			else if (rxDbm > -8) { rxBadge = 'High'; rxCls = 'warn'; }
			else { rxBadge = 'Critical'; rxCls = 'err'; }
		}

		var txDbm = nwToDbm(tel.tx_power_nw);
		var biasMa = tel.bias_ua != null ? tel.bias_ua / 1000 : null;
		var txOpenLoop = (tel.tx_power_nw != null && tel.tx_power_nw <= 100 && biasMa != null && biasMa >= 5);
		var txVal = txDbm != null ? txDbm.toFixed(2) : '-';
		var txUnit = 'dBm';
		var txBadge = 'Off', txCls = 'muted', txPct = 0, txBarCls = 'muted', txSub = tel.tx_power_nw != null ? fmtInt(tel.tx_power_nw) + ' nW' : '-';
		if (txOpenLoop) {
			txVal = 'N/A';
			txUnit = '';
			txBadge = 'Open-Loop';
			txCls = st.carrier ? 'ok' : 'muted';
			txPct = 0;
			txBarCls = 'muted';
			txSub = (st.carrier ? 'TX active' : 'Open-loop') + ' · uncalibrated monitor (' + fmtInt(tel.tx_power_nw) + ' nW)';
		} else if (txDbm != null) {
			txPct = clampPct(txDbm, -40, 5);
			if (txDbm >= -1 && txDbm <= 5) { txBadge = 'Good'; txCls = 'ok'; }
			else if (txDbm >= -5 && txDbm < -1) { txBadge = 'Low'; txCls = 'warn'; }
			else { txBadge = 'Very Low'; txCls = 'err'; }
			txBarCls = txCls;
		}

		var biasBadge = '-', biasCls = 'muted', biasPct = 0;
		if (biasMa != null) {
			biasPct = clampPct(biasMa, 0, 70);
			if (biasMa < 2) { biasBadge = 'Idle'; biasCls = 'muted'; }
			else if (biasMa <= 40) { biasBadge = 'Normal'; biasCls = 'ok'; }
			else if (biasMa <= 55) { biasBadge = 'High'; biasCls = 'warn'; }
			else { biasBadge = 'Danger'; biasCls = 'err'; }
		}

		var tempC = tel.temp_mc != null ? tel.temp_mc / 1000 : null;
		var bosaTempC = tel.bosa_temp_mc != null ? tel.bosa_temp_mc / 1000 : null;
		var tempBadge = '-', tempCls = 'muted', tempPct = 0;
		if (tempC != null) {
			tempPct = clampPct(tempC, 0, 85);
			if (tempC < 60) { tempBadge = 'Cool'; tempCls = 'ok'; }
			else if (tempC <= 72) { tempBadge = 'Warm'; tempCls = 'warn'; }
			else { tempBadge = 'Hot'; tempCls = 'err'; }
		}
		var tempSub = bosaTempC != null ? ('BOSA: ' + bosaTempC.toFixed(1) + ' °C') : '';

		var kpis = E('div', { 'class': 'xpon-kpis' }, [
			kpiCard('RX Optical Power', rxBadge, rxCls,
				rxDbm != null ? rxDbm.toFixed(2) : '-', 'dBm',
				tel.rx_power_nw != null ? fmtInt(tel.rx_power_nw) + ' nW  (good: -27 to -8)' : '-',
				rxPct, rxCls),
			kpiCard('TX Optical Power', txBadge, txCls,
				txVal, txUnit,
				txSub, txPct, txBarCls),
			kpiCard('Laser TX Bias', biasBadge, biasCls,
				biasMa != null ? biasMa.toFixed(2) : '-', 'mA',
				biasMa != null ? 'Safe operating range: 2–40 mA' : '-',
				biasPct, biasCls),
			kpiCard('Transceiver Temp', tempBadge, tempCls,
				tempC != null ? tempC.toFixed(1) : '-', '°C',
				tempSub, tempPct, tempCls)
		]);

		// Card A: Protocol detail (EPON OAM & LLID or GPON OMCI & PLOAM)
		var protoCard;
		if (isEpon) {
			var oSt = OAM_STATES[oam.oam_state] || { label: 'Unknown', cls: 'muted' };
			var linkRows = links.map(function(l) {
				var lCls = (l.link_state_name === 'registered') ? 'ok' : (l.enabled ? 'warn' : 'muted');
				return E('tr', {}, [
					E('td', {}, '#' + (l.link_id != null ? l.link_id : '-')),
					E('td', { 'class': 'xpon-mono' }, fmtHex16(l.wire_id) + ' (' + num(l.wire_id) + ')'),
					E('td', {}, pill(l.link_state_name || String(l.link_state), lCls)),
					E('td', { 'class': 'xpon-mono' }, l.mac_addr || '-'),
					E('td', {}, l.rtt_tq != null ? l.rtt_tq + ' tq' : '-')
				]);
			});

			protoCard = E('div', { 'class': 'xpon-card' }, [
				E('div', { 'class': 'xpon-sec-title' }, [
					E('span', {}, _('EPON OAM & LLID')),
					pill(oam.channel_up ? 'Channel UP' : 'Channel Down', oam.channel_up ? 'ok' : 'warn')
				]),
				E('div', { 'class': 'xpon-kv' }, [
					kvItem('OAM Discovery', (oam.oam_state != null ? oam.oam_state + ' · ' : '') + oSt.label),
					kvItem('Extension', oam.ext_name ? oam.ext_name.toUpperCase() : 'None'),
					kvItem('Remote OLT OUI', oam.remote_oui || '-', true),
					kvItem('Registered Links', links.length ? String(links.length) : '0')
				]),
				E('div', { 'class': 'xpon-counters' }, [
					counterTile('OAM RX', oam.rx_packets, false),
					counterTile('OAM TX', oam.tx_packets, false),
					counterTile('RX Drop', oam.rx_dropped, true),
					counterTile('TX Err', oam.tx_errors, true)
				]),
				links.length ? E('div', { 'class': 'xpon-tbl-wrap' }, [
					E('table', { 'class': 'xpon-tbl' }, [
						E('thead', {}, E('tr', {}, [
							E('th', {}, _('Link')),
							E('th', {}, _('LLID')),
							E('th', {}, _('State')),
							E('th', {}, _('MAC')),
							E('th', {}, _('RTT'))
						])),
						E('tbody', {}, linkRows)
					])
				]) : ''
			]);
		} else {
			var pLabel = PLOAM_STATES[ploam.ploam_state] || (ploam.ploam_state != null ? 'State ' + ploam.ploam_state : '-');
			protoCard = E('div', { 'class': 'xpon-card' }, [
				E('div', { 'class': 'xpon-sec-title' }, [
					E('span', {}, _('GPON OMCI & PLOAM')),
					pill(omci.operational ? 'Operational' : 'Waiting', omci.operational ? 'ok' : 'warn')
				]),
				E('div', { 'class': 'xpon-kv' }, [
					kvItem('PLOAM State', pLabel),
					kvItem('ONU-ID / EqD', (hw.onu_id != null ? hw.onu_id : '-') + ' / ' + (hw.eqd != null ? hw.eqd : '-')),
					kvItem('OLT Vendor / Equip', (omci.olt_vendor || '-') + ' / ' + (omci.olt_equip_id || '-')),
					kvItem('OLT Profile', omci.olt_profile_name || '-'),
					kvItem('MIB Sync / Objects', (omci.mib_sync != null ? omci.mib_sync : '-') + ' / ' + (omci.mib_objects != null ? omci.mib_objects : '-')),
					kvItem('VEIP Slot', omci.veip_slot != null ? String(omci.veip_slot) : '-')
				]),
				E('div', { 'class': 'xpon-counters' }, [
					counterTile('OMCI RX', omci.rx_packets, false),
					counterTile('OMCI TX', omci.tx_packets, false),
					counterTile('RX Drop', omci.rx_dropped, true),
					counterTile('TX Err', omci.tx_errors, true)
				])
			]);
		}

		// Card B: Link & Hardware Health
		var voltStr = tel.voltage_uv != null ? (tel.voltage_uv / 1e6).toFixed(3) + ' V' : '-';
		var hwReadyCls = (st.hw_readiness_name === 'active' || st.hw_readiness_name === 'ready') ? 'ok'
			: (st.hw_readiness_name === 'faulted' ? 'err' : 'warn');
		var fecText = (hw.fec_ds ? 'ON' : 'OFF') + ' / ' + (hw.fec_us ? 'ON' : 'OFF');

		var hwCard = E('div', { 'class': 'xpon-card' }, [
			E('div', { 'class': 'xpon-sec-title' }, [
				E('span', {}, _('Link & Hardware Health')),
				pill(st.hw_readiness_name || 'unknown', hwReadyCls)
			]),
			E('div', { 'class': 'xpon-kv' }, [
				kvItem('Admin State', st.admin_up ? pill('UP', 'ok') : pill('DOWN', 'err')),
				kvItem('Supply Voltage', voltStr),
				kvItem('FEC (DS / US)', fecText),
				kvItem('Optical Alarms', tel.optical_alarms ? pill('Flag 0x' + num(tel.optical_alarms).toString(16), 'warn') : pill('Clear', 'ok')),
				kvItem('Superframe', fmtInt(hw.superframe), true),
				kvItem('ToD Sync', hw.tod_synced ? pill('Synced', 'ok') : pill('Unsynced', 'muted'))
			]),
			E('div', { 'class': 'xpon-counters' }, [
				counterTile('BIP Err', hw.bip_errors, true),
				counterTile('FEC Uncorr', hw.fec_uncorr_cw, true),
				counterTile('CRC Err', hw.rx_crc_errors, true),
				counterTile('HEC Err', hw.rx_hec_errors, true),
				counterTile('RX LOF', hw.rx_lof, true),
				counterTile('FIFO Err', hw.fifo_errors, true)
			])
		]);

		var now = new Date();
		var ts = ('0' + now.getHours()).slice(-2) + ':' +
			('0' + now.getMinutes()).slice(-2) + ':' +
			('0' + now.getSeconds()).slice(-2);

		var footer = E('div', { 'class': 'xpon-foot' }, [
			E('span', {}, _('Last updated: %s · auto-refresh every 5s').format(ts)),
			E('a', {
				'class': 'cbi-button cbi-button-apply',
				'href': L.url('admin', 'network', 'xpon', 'config')
			}, _('Configure xPON'))
		]);

		return E('div', { 'class': 'xpon-dash' }, [
			hero,
			kpis,
			E('div', { 'class': 'xpon-grid2' }, [ protoCard, hwCard ]),
			footer
		]);
	},

	render: function(data) {
		ensureCss();
		var container = E('div', { 'class': 'cbi-map' }, [
			E('h2', {}, _('xPON Status')),
			E('div', { 'id': 'xpon-status-body' }, this.renderContent(data))
		]);
		var self = this;

		poll.add(function() {
			return self.load().then(function(next) {
				var el = document.getElementById('xpon-status-body');
				if (el) dom.content(el, self.renderContent(next));
			});
		}, 5);

		return container;
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
