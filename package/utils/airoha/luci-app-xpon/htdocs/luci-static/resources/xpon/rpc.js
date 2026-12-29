'use strict';
'require baseclass';
'require rpc';

var object = 'xpon.agent';

function declare(method, params, expect) {
	return rpc.declare({
		object: object,
		method: method,
		params: params || [],
		expect: expect || {}
	});
}

return baseclass.extend({
	family: declare('family', [], { family: {} }),
	devices: declare('devices', [], { devices: [] }),
	devGet: declare('dev_get', [ 'dev_id', 'netdev' ], { device: {} }),
	status: declare('status', [ 'dev_id', 'netdev' ], { status: {} }),
	hwStatus: declare('hw_status', [ 'dev_id', 'netdev' ], { hw_status: {} }),
	telemetry: declare('telemetry', [ 'dev_id', 'netdev' ], { telemetry: {} }),
	crypto: declare('crypto', [ 'dev_id', 'netdev' ], { crypto: {} }),
	ploamStatus: declare('ploam_status', [ 'dev_id', 'netdev' ], { ploam: {} }),
	oamStatus: declare('oam_status', [ 'dev_id', 'netdev' ], { oam: {} }),
	omciStatus: declare('omci_status', [ 'dev_id', 'netdev' ], { omci: {} }),
	links: declare('links', [ 'dev_id', 'netdev' ], { links: [] }),
	endpoints: declare('endpoints', [ 'dev_id', 'netdev' ], { endpoints: [] }),
	unis: declare('unis', [ 'dev_id', 'netdev' ], { unis: [] }),
	tconts: declare('tconts', [ 'dev_id', 'netdev' ], { tconts: [] }),
	gems: declare('gems', [ 'dev_id', 'netdev' ], { gems: [] }),
	modeSet: declare('mode_set', [ 'dev_id', 'netdev', 'mode', 'tech', 'rx_rate_mbps', 'tx_rate_mbps' ], {}),
	configList: declare('config_list', [ 'dev_id', 'netdev' ], { config: [] }),
	configGet: declare('config_get', [ 'dev_id', 'netdev', 'key' ], { config: {} }),
	configSet: declare('config_set', [ 'dev_id', 'netdev', 'key', 'value' ], {}),
	linkSet: declare('link_set', [ 'dev_id', 'netdev', 'id', 'enabled' ], {}),
	reportGet: declare('report_get', [ 'dev_id', 'netdev', 'id', 'queue', 'set' ], { report: {} }),
	reportSet: declare('report_set', [ 'dev_id', 'netdev', 'id', 'queue', 'set', 'sets', 'threshold_tq' ], {}),
	presetList: declare('preset_list', [], { presets: {} }),
	presetApply: declare('preset_apply', [ 'preset', 'overrides' ], {}),
	apply: declare('apply', [ 'dev_id', 'netdev' ], {})
});
