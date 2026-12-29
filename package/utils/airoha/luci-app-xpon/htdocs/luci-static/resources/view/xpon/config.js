'use strict';
'require form';
'require uci';
'require ui';
'require view';
'require xpon.rpc as xpon';

return view.extend({
	load: function() {
		return Promise.all([
			uci.load('xpon'),
			xpon.presetList().catch(function() { return {}; }),
			xpon.devGet().catch(function() { return {}; }),
			xpon.configList().catch(function() { return []; })
		]);
	},

	render: function(data) {
		var presets = data[1] || {};
		var dev = data[2] || {};
		var cfgList = Array.isArray(data[3]) ? data[3] : [];
		var activeCfg = {};
		cfgList.forEach(function(item) {
			if (item && item.option) activeCfg[item.option] = item;
		});
		function activeDesc(opt) {
			var c = activeCfg[opt];
			if (!c || c.value == null || c.value === '') return undefined;
			return _('Active: %s (%s)').format(String(c.value), c.source_name || 'kernel');
		}
		var m, s, o;

		m = new form.Map('xpon', _('xPON Configuration'),
			_('Configure GPON/EPON mode, identity, OMCI/OLT profile, and OAM options. Empty fields leave NVMEM or driver defaults unchanged.'));

		s = m.section(form.NamedSection, 'main', 'agent', _('General & Mode'));
		s.anonymous = false;

		o = s.option(form.Value, 'netdev', _('PON Netdev'));
		o.placeholder = 'pon0';
		o.rmempty = true;

		o = s.option(form.ListValue, 'mode', _('PON Mode'));
		o.value('', _('Auto (kernel default)'));
		o.value('gpon', 'GPON');
		o.value('epon', 'EPON');
		o.value('xgpon', 'XG-PON');
		o.value('xgspon', 'XGS-PON');
		o.value('xepon', '10G-EPON');
		o.rmempty = true;
		if (dev.tech_name)
			o.description = _('Active mode: %s').format(dev.tech_name);

		o = s.option(form.ListValue, 'preset', _('ISP Preset (optional)'));
		o.value('', _('None (manual)'));
		Object.keys(presets).sort().forEach(function(k) {
			o.value(k, k + (presets[k].description ? ' - ' + presets[k].description : ''));
		});
		o.rmempty = true;

		o = s.option(form.ListValue, 'onu_type', _('ONU Type'));
		o.value('', _('Default'));
		o.value('sfu', 'SFU');
		o.value('hgu', 'HGU');
		o.value('mdu', 'MDU');
		o.value('sbu', 'SBU');
		o.value('mtu', 'MTU');
		o.value('cbu', 'CBU');
		o.rmempty = true;

		s = m.section(form.NamedSection, 'main', 'agent', _('ONU Identity'));
		s.option(form.Value, 'serial_number', _('Serial Number')).rmempty = true;
		o = s.option(form.Value, 'vendor_id', _('Vendor ID (4 chars)'));
		o.maxlength = 4;
		o.rmempty = true;
		o = s.option(form.Value, 'password', _('GPON Password / SLID'));
		o.password = true;
		o.rmempty = true;
		o = s.option(form.Value, 'reg_id', _('Registration ID'));
		o.password = true;
		o.rmempty = true;
		s.option(form.Value, 'equipment_id', _('Equipment ID')).rmempty = true;
		s.option(form.Value, 'hw_version', _('Hardware Version')).rmempty = true;
		s.option(form.Value, 'sw_version_0', _('Software Version 0')).rmempty = true;
		s.option(form.Value, 'sw_version_1', _('Software Version 1')).rmempty = true;

		s = m.section(form.NamedSection, 'main', 'agent', _('GPON / OMCI Settings'));
		o = s.option(form.ListValue, 'olt_profile', _('OLT Profile'));
		[ 'auto', 'generic', 'nokia-alcl', 'dasan', 'huawei', 'fiberhome',
		  'zte', 'adtran', 'bt-pon', 'genexis', 'tplink', 'zyxel' ].forEach(function(p) {
			o.value(p, p);
		});
		o.rmempty = true;

		o = s.option(form.ListValue, 'olt_profile_force', _('Force OLT Profile'));
		[ 'unspecified', 'generic', 'nokia-alcl', 'dasan', 'huawei', 'fiberhome',
		  'zte', 'adtran', 'bt-pon', 'genexis', 'tplink', 'zyxel' ].forEach(function(p) {
			o.value(p, p);
		});
		o.rmempty = true;

		s.option(form.Value, 'omcc_version', _('OMCC Version')).rmempty = true;
		s.option(form.Value, 'veip_slot', _('VEIP Slot (0-127, 255=auto)')).rmempty = true;
		o = s.option(form.Flag, 'omci_permissive', _('Permissive OMCI'));
		o.default = '0';
		o.rmempty = false;
		o.description = activeDesc('omci_permissive');
		o = s.option(form.Flag, 'omci_fake', _('Fake unsupported OMCI'));
		o.default = '0';
		o.rmempty = false;
		o.description = activeDesc('omci_fake');
		o = s.option(form.Flag, 'dying_gasp', _('Dying Gasp'));
		o.default = '1';
		o.rmempty = false;
		o.description = activeDesc('dying_gasp');
		o = s.option(form.ListValue, 'olt_reboot', _('Allow OLT-requested reboot'));
		o.value('', _('Kernel default'));
		o.value('0', _('Ignore'));
		o.value('1', _('Allow'));
		o.rmempty = true;

		s = m.section(form.NamedSection, 'main', 'agent', _('EPON / CTC OAM Settings'));
		s.option(form.Value, 'loid', _('LOID')).rmempty = true;
		o = s.option(form.Value, 'loid_password', _('LOID Password'));
		o.password = true;
		o.rmempty = true;
		o = s.option(form.Flag, 'ctc_extension', _('CTC OAM Extension'));
		o.default = '0';
		o.rmempty = false;
		o.description = activeDesc('ctc_extension');

		return m.render();
	},

	handleSaveApply: function(ev, mode) {
		return this.super('handleSaveApply', [ ev, mode ]).then(function() {
			return xpon.apply();
		}).then(function(res) {
			if (res && res.success === false)
				ui.addNotification(null, E('p', _('Applied with errors: %s').format(JSON.stringify(res.errors))), 'warning');
			else
				ui.addNotification(null, E('p', _('xPON configuration applied.')), 'info');
		});
	}
});
