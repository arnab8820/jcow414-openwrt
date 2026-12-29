// SPDX-License-Identifier: GPL-2.0-only
/*
 * Native ucode binding for the unified Linux xPON Generic Netlink v3 API
 * (XPON_GENL_NAME = "xpon", XPON_GENL_VERSION = 3).
 */

#include <limits.h>
#include <net/if.h>
#include <stdlib.h>
#include <string.h>
#include <ucode/module.h>

#include <linux/xpon.h>
#include "nl_transport.h"

struct field {
	unsigned int attr;
	const char *name;
	/* >0: unsigned int bytes, 0: NUL string, -4: s32, -3: 3B OUI, -6: 6B MAC */
	int size;
};

static const struct field fields[] = {
	{ XPON_ATTR_DEV_ID, "dev_id", 4 },
	{ XPON_ATTR_IFINDEX, "ifindex", 4 },
	{ XPON_ATTR_NAME, "name", 0 },
	{ XPON_ATTR_TECH, "tech", 1 },
	{ XPON_ATTR_RX_RATE_MBPS, "rx_rate_mbps", 4 },
	{ XPON_ATTR_TX_RATE_MBPS, "tx_rate_mbps", 4 },
	{ XPON_ATTR_MODE_FLAGS, "mode_flags", 4 },
	{ XPON_ATTR_CAPABILITIES, "capabilities", 4 },
	{ XPON_ATTR_MAX_TCONTS, "max_tconts", 2 },
	{ XPON_ATTR_MAX_GEMS, "max_gems", 2 },
	{ XPON_ATTR_MAX_LINKS, "max_links", 2 },
	{ XPON_ATTR_MAX_ENDPOINTS, "max_endpoints", 2 },
	{ XPON_ATTR_MAX_QUEUES, "max_queues", 1 },
	{ XPON_ATTR_MAX_REPORT_SETS, "max_report_sets", 1 },
	{ XPON_ATTR_UNI_COUNT, "uni_count", 1 },
	{ XPON_ATTR_ONU_TYPE, "onu_type", 1 },

	{ XPON_ATTR_CONFIG_KEY, "config_key", 2 },
	{ XPON_ATTR_CONFIG_SOURCE, "config_source", 1 },

	{ XPON_ATTR_HW_READINESS, "hw_readiness", 1 },
	{ XPON_ATTR_REGISTRATION, "registration", 1 },
	{ XPON_ATTR_ADMIN_UP, "admin_up", 1 },
	{ XPON_ATTR_CARRIER, "carrier", 1 },
	{ XPON_ATTR_SIGNAL_DETECT, "signal_detect", 1 },
	{ XPON_ATTR_LOS, "los", 1 },
	{ XPON_ATTR_CHANGED, "changed", 4 },

	{ XPON_ATTR_HW_VALID, "hw_valid", 4 },
	{ XPON_ATTR_SUPERFRAME, "superframe", 8 },
	{ XPON_ATTR_ONU_ID, "onu_id", 2 },
	{ XPON_ATTR_EQD, "eqd", 4 },
	{ XPON_ATTR_TOD_SYNCED, "tod_synced", 1 },
	{ XPON_ATTR_TOD_SUPERFRAME, "tod_superframe", 4 },
	{ XPON_ATTR_TOD_SEC, "tod_sec", 8 },
	{ XPON_ATTR_TOD_NSEC, "tod_nsec", 4 },
	{ XPON_ATTR_FEC_DS, "fec_ds", 1 },
	{ XPON_ATTR_FEC_US, "fec_us", 1 },
	{ XPON_ATTR_BIP_ERRORS, "bip_errors", 8 },
	{ XPON_ATTR_FEC_CORR_BYTES, "fec_corr_bytes", 4 },
	{ XPON_ATTR_FEC_CORR_CW, "fec_corr_cw", 4 },
	{ XPON_ATTR_FEC_UNCORR_CW, "fec_uncorr_cw", 4 },
	{ XPON_ATTR_FEC_TOTAL_CW, "fec_total_cw", 4 },
	{ XPON_ATTR_RX_FRAMES, "rx_frames", 8 },
	{ XPON_ATTR_TX_FRAMES, "tx_frames", 8 },
	{ XPON_ATTR_RX_CRC_ERRORS, "rx_crc_errors", 8 },
	{ XPON_ATTR_RX_HEC_ERRORS, "rx_hec_errors", 8 },
	{ XPON_ATTR_RX_LOF, "rx_lof", 4 },
	{ XPON_ATTR_FIFO_ERRORS, "fifo_errors", 4 },

	{ XPON_ATTR_TELEM_VALID, "valid", 4 },
	{ XPON_ATTR_TEMP_MC, "temp_mc", -4 },
	{ XPON_ATTR_BOSA_TEMP_MC, "bosa_temp_mc", -4 },
	{ XPON_ATTR_VOLTAGE_UV, "voltage_uv", 4 },
	{ XPON_ATTR_BIAS_UA, "bias_ua", 4 },
	{ XPON_ATTR_TX_POWER_NW, "tx_power_nw", 4 },
	{ XPON_ATTR_RX_POWER_NW, "rx_power_nw", 4 },
	{ XPON_ATTR_OPTICAL_ALARMS, "optical_alarms", 4 },
	{ XPON_ATTR_TX_FAULT, "tx_fault", 1 },
	{ XPON_ATTR_ROGUE_ONU, "rogue_onu", 1 },

	{ XPON_ATTR_CRYPTO_MODE, "crypto_mode", 1 },
	{ XPON_ATTR_CRYPTO_STATE, "crypto_state", 1 },
	{ XPON_ATTR_CRYPTO_DIR, "crypto_dir", 1 },
	{ XPON_ATTR_CRYPTO_KEY_IDX, "crypto_key_idx", 1 },
	{ XPON_ATTR_CRYPTO_SWITCH_SF, "crypto_switch_sf", 4 },
	{ XPON_ATTR_CRYPTO_EXCHANGES, "crypto_exchanges", 4 },
	{ XPON_ATTR_CRYPTO_PLOAM_IK, "crypto_ploam_ik", 1 },
	{ XPON_ATTR_CRYPTO_OMCC_IK, "crypto_omcc_ik", 1 },

	{ XPON_ATTR_PLOAM_STATE, "ploam_state", 1 },
	{ XPON_ATTR_PLOAM_TO1_FAILS, "ploam_to1_fails", 4 },
	{ XPON_ATTR_PLOAM_RX_MSGS, "ploam_rx_msgs", 4 },
	{ XPON_ATTR_PLOAM_TX_MSGS, "ploam_tx_msgs", 4 },
	{ XPON_ATTR_PLOAM_DROPS, "ploam_drops", 4 },
	{ XPON_ATTR_ALLOC_ID, "alloc_id", 2 },
	{ XPON_ATTR_ME_ID, "me_id", 2 },
	{ XPON_ATTR_TCONT_ME_ID, "tcont_me_id", 2 },
	{ XPON_ATTR_HW_SLOT, "hw_slot", 2 },
	{ XPON_ATTR_POLICY, "policy", 1 },
	{ XPON_ATTR_HW_ACTIVE, "hw_active", 1 },
	{ XPON_ATTR_GEM_PORT_ID, "gem_port_id", 2 },
	{ XPON_ATTR_GEM_DIR, "gem_dir", 1 },
	{ XPON_ATTR_GEM_TYPE, "gem_type", 1 },
	{ XPON_ATTR_GEM_COUNT, "gem_count", 2 },

	{ XPON_ATTR_ID, "id", 4 },
	{ XPON_ATTR_TYPE, "type", 1 },
	{ XPON_ATTR_WIRE_ID, "wire_id", 2 },
	{ XPON_ATTR_SCHEDULER_ID, "scheduler_id", 2 },
	{ XPON_ATTR_LINK_ID, "link_id", 4 },
	{ XPON_ATTR_LINK_STATE, "link_state", 1 },
	{ XPON_ATTR_MAC_ADDR, "mac_addr", -6 },
	{ XPON_ATTR_RTT_TQ, "rtt_tq", 4 },
	{ XPON_ATTR_TIME_DRIFT, "time_drift", 4 },
	{ XPON_ATTR_QUEUE, "queue", 1 },
	{ XPON_ATTR_ENABLED, "enabled", 1 },
	{ XPON_ATTR_NETDEV_IFINDEX, "netdev_ifindex", 4 },
	{ XPON_ATTR_REPORT_SET, "report_set", 1 },
	{ XPON_ATTR_REPORT_SETS, "report_sets", 1 },
	{ XPON_ATTR_THRESHOLD_TQ, "threshold_tq", 4 },

	{ XPON_ATTR_RX_PACKETS, "rx_packets", 8 },
	{ XPON_ATTR_RX_BYTES, "rx_bytes", 8 },
	{ XPON_ATTR_RX_DROPPED, "rx_dropped", 8 },
	{ XPON_ATTR_TX_PACKETS, "tx_packets", 8 },
	{ XPON_ATTR_TX_BYTES, "tx_bytes", 8 },
	{ XPON_ATTR_TX_ERRORS, "tx_errors", 8 },

	{ XPON_ATTR_CTRL_OWNER, "ctrl_owner", 1 },
	{ XPON_ATTR_CHANNEL_UP, "channel_up", 1 },
	{ XPON_ATTR_OPERATIONAL, "operational", 1 },
	{ XPON_ATTR_MIB_SYNC, "mib_sync", 2 },
	{ XPON_ATTR_MIB_OBJECTS, "mib_objects", 4 },
	{ XPON_ATTR_OLT_VENDOR, "olt_vendor", 0 },
	{ XPON_ATTR_OLT_EQUIP_ID, "olt_equip_id", 0 },
	{ XPON_ATTR_OLT_VERSION, "olt_version", 0 },
	{ XPON_ATTR_OLT_PROFILE, "olt_profile", 1 },
	{ XPON_ATTR_OLT_QUIRKS, "olt_quirks", 4 },
	{ XPON_ATTR_OAM_STATE, "oam_state", 1 },
	{ XPON_ATTR_OAM_REMOTE_OUI, "remote_oui", -3 },
	{ XPON_ATTR_OAM_EXT_NAME, "ext_name", 0 },
	{ XPON_ATTR_AGENT_RESPONSES, "agent_responses", 8 },
	{ XPON_ATTR_AGENT_DUPLICATES, "agent_duplicates", 8 },
	{ XPON_ATTR_AGENT_UNSUPPORTED, "agent_unsupported", 8 },
	{ XPON_ATTR_VEIP_SLOT, "veip_slot", 1 },
};

struct reply {
	uc_vm_t *vm;
	uc_value_t *value;
	bool array;
	uint8_t cmd;
};

static uc_value_t *failure(int ret, const char *where)
{
	set_errno_error(ret, where);
	return NULL;
}

static bool number(uc_value_t *v, uint32_t max, uint32_t *out)
{
	uint64_t n;

	if (ucv_type(v) != UC_INTEGER)
		return false;
	errno = 0;
	n = ucv_uint64_get(v);
	if (errno || n > max)
		return false;
	*out = (uint32_t)n;
	return true;
}

static int parse_xpon_attrs(struct nlattr *attr, int remaining,
		       struct nlattr **attrs, unsigned int max_attr)
{
	while (remaining > 0) {
		unsigned int type;
		int step;

		if (!attr_ok(attr, remaining))
			return -EBADMSG;
		type = attr->nla_type & NLA_TYPE_MASK;
		if (type && type <= max_attr && type != XPON_ATTR_PAD) {
			if (!attrs[type])
				attrs[type] = attr;
		}
		step = nla_align_len(attr->nla_len);
		if (step <= 0 || step > remaining)
			return -EBADMSG;
		remaining -= step;
		attr = (void *)((char *)attr + step);
	}
	return 0;
}

static uc_value_t *decode_modes(uc_vm_t *vm, struct nlattr *nest)
{
	uc_value_t *arr = ucv_array_new(vm);
	struct nlattr *entry = nla_data_ptr(nest);
	int rem = nla_payload_len(nest);

	while (rem > 0) {
		struct nlattr *ma[XPON_MODE_ATTR_MAX + 1] = {};
		int step;

		if (!attr_ok(entry, rem))
			break;
		if (!parse_xpon_attrs(nla_data_ptr(entry), nla_payload_len(entry),
				 ma, XPON_MODE_ATTR_MAX)) {
			uc_value_t *m = ucv_object_new(vm);

			if (ma[XPON_MODE_ATTR_TECH] &&
			    nla_payload_len(ma[XPON_MODE_ATTR_TECH]) == 1)
				ucv_object_add(m, "tech",
					ucv_uint64_new(attr_u8(ma[XPON_MODE_ATTR_TECH])));
			if (ma[XPON_MODE_ATTR_RX_RATE_MBPS] &&
			    nla_payload_len(ma[XPON_MODE_ATTR_RX_RATE_MBPS]) == 4)
				ucv_object_add(m, "rx_rate_mbps",
					ucv_uint64_new(attr_u32(ma[XPON_MODE_ATTR_RX_RATE_MBPS])));
			if (ma[XPON_MODE_ATTR_TX_RATE_MBPS] &&
			    nla_payload_len(ma[XPON_MODE_ATTR_TX_RATE_MBPS]) == 4)
				ucv_object_add(m, "tx_rate_mbps",
					ucv_uint64_new(attr_u32(ma[XPON_MODE_ATTR_TX_RATE_MBPS])));
			if (ma[XPON_MODE_ATTR_FLAGS] &&
			    nla_payload_len(ma[XPON_MODE_ATTR_FLAGS]) == 4)
				ucv_object_add(m, "flags",
					ucv_uint64_new(attr_u32(ma[XPON_MODE_ATTR_FLAGS])));
			ucv_array_push(arr, m);
		}
		step = nla_align_len(entry->nla_len);
		if (step <= 0 || step > rem)
			break;
		rem -= step;
		entry = (void *)((char *)entry + step);
	}
	return arr;
}

static int decode_reply(struct nlmsghdr *nlh, void *arg)
{
	struct reply *r = arg;
	struct genlmsghdr *genl;
	struct nlattr *attrs[XPON_ATTR_MAX + 1] = {};
	uc_value_t *obj;
	char name[IF_NAMESIZE];
	int ret;

	if (nlh->nlmsg_len < NLMSG_LENGTH(GENL_HDRLEN))
		return -EBADMSG;
	genl = NLMSG_DATA(nlh);
	if (genl->version != XPON_GENL_VERSION || genl->cmd != r->cmd)
		return -EPROTO;

	ret = parse_xpon_attrs((void *)((char *)genl + GENL_HDRLEN),
			  nlh->nlmsg_len - NLMSG_HDRLEN - GENL_HDRLEN,
			  attrs, XPON_ATTR_MAX);
	if (ret)
		return ret;

	obj = ucv_object_new(r->vm);
	for (size_t i = 0; i < sizeof(fields) / sizeof(fields[0]); i++) {
		const struct field *f = &fields[i];
		struct nlattr *attr = attrs[f->attr];
		uc_value_t *value = NULL;
		int len, expect = f->size < 0 ? -f->size : f->size;

		if (!attr)
			continue;
		len = nla_payload_len(attr);
		if (expect ? len != expect : len <= 0)
			continue;

		switch (f->size) {
		case 1: value = ucv_uint64_new(attr_u8(attr)); break;
		case 2: value = ucv_uint64_new(attr_u16(attr)); break;
		case 4: value = ucv_uint64_new(attr_u32(attr)); break;
		case -4: value = ucv_int64_new(attr_s32(attr)); break;
		case -3: {
			const uint8_t *b = nla_data_ptr(attr);
			char oui[16];

			snprintf(oui, sizeof(oui), "%02x:%02x:%02x",
				 b[0], b[1], b[2]);
			value = ucv_string_new(oui);
			break;
		}
		case -6: {
			const uint8_t *b = nla_data_ptr(attr);
			char mac[24];

			snprintf(mac, sizeof(mac), "%02x:%02x:%02x:%02x:%02x:%02x",
				 b[0], b[1], b[2], b[3], b[4], b[5]);
			value = ucv_string_new(mac);
			break;
		}
		case 8: {
			char count[32];

			snprintf(count, sizeof(count), "%llu",
				 (unsigned long long)attr_u64(attr));
			value = ucv_string_new(count);
			break;
		}
		default:
			value = ucv_string_new_length(nla_data_ptr(attr),
				((const char *)nla_data_ptr(attr))[len - 1] == '\0' ?
				len - 1 : len);
			break;
		}
		ucv_object_add(obj, f->name, value);
	}

	if (attrs[XPON_ATTR_AVAILABLE_MODES])
		ucv_object_add(obj, "available_modes",
			       decode_modes(r->vm, attrs[XPON_ATTR_AVAILABLE_MODES]));

	if (attrs[XPON_ATTR_CONFIG_VALUE]) {
		struct nlattr *cv = attrs[XPON_ATTR_CONFIG_VALUE];
		int len = nla_payload_len(cv);
		const char *data = nla_data_ptr(cv);

		ucv_object_add(obj, "raw_len", ucv_uint64_new(len));
		if (len == 1)
			ucv_object_add(obj, "u8", ucv_uint64_new(*(const uint8_t *)data));
		ucv_object_add(obj, "value",
			       ucv_string_new_length(data,
				(len > 0 && data[len - 1] == '\0') ? len - 1 : len));
	}

	if (attrs[XPON_ATTR_IFINDEX] &&
	    nla_payload_len(attrs[XPON_ATTR_IFINDEX]) == 4 &&
	    if_indextoname(attr_u32(attrs[XPON_ATTR_IFINDEX]), name))
		ucv_object_add(obj, "netdev", ucv_string_new(name));

	if (r->array)
		ucv_array_push(r->value, obj);
	else {
		ucv_put(r->value);
		r->value = obj;
	}
	return 0;
}

static int open_client(struct genl_client *ctx)
{
	int ret = nl_open(ctx, XPON_GENL_NAME);

	if (!ret && ctx->family_version != XPON_GENL_VERSION) {
		nl_close(ctx);
		return -EPROTONOSUPPORT;
	}
	return ret;
}

static int add_dev_target(struct nl_request *req, uc_value_t *target)
{
	uint32_t id;

	if (!target || ucv_type(target) == UC_NULL)
		return add_u32(req, XPON_ATTR_DEV_ID, 0);
	if (ucv_type(target) == UC_INTEGER) {
		if (!number(target, UINT32_MAX, &id))
			return -EINVAL;
		return add_u32(req, XPON_ATTR_DEV_ID, id);
	}
	if (ucv_type(target) == UC_STRING && ucv_string_length(target)) {
		id = if_nametoindex(ucv_string_get(target));
		if (!id)
			return -ENODEV;
		return add_u32(req, XPON_ATTR_IFINDEX, id);
	}
	return -EINVAL;
}

static uc_value_t *uc_family(uc_vm_t *vm, size_t nargs)
{
	struct genl_client ctx;
	uc_value_t *value;
	int ret = nl_open(&ctx, XPON_GENL_NAME);
	(void)nargs;

	if (ret)
		return failure(ret, "resolve xPON family");
	value = ucv_object_new(vm);
	ucv_object_add(value, "name", ucv_string_new(XPON_GENL_NAME));
	ucv_object_add(value, "version", ucv_uint64_new(ctx.family_version));
	ucv_object_add(value, "client_version", ucv_uint64_new(XPON_GENL_VERSION));
	ucv_object_add(value, "compatible",
		       ucv_boolean_new(ctx.family_version == XPON_GENL_VERSION));
	nl_close(&ctx);
	set_error(0, "success");
	return value;
}

static uc_value_t *uc_devices(uc_vm_t *vm, size_t nargs)
{
	struct genl_client ctx;
	struct nl_request req;
	struct reply r = { .vm = vm, .cmd = XPON_CMD_DEV_GET, .array = true };
	int ret;
	(void)nargs;

	ret = open_client(&ctx);
	if (ret)
		return failure(ret, "open xPON netlink");
	r.value = ucv_array_new(vm);
	request_init(&ctx, &req, ctx.family_id, XPON_CMD_DEV_GET,
		     XPON_GENL_VERSION, NLM_F_DUMP);
	ret = request_exec(&ctx, &req, true, decode_reply, &r);
	nl_close(&ctx);
	if (ret) {
		ucv_put(r.value);
		return failure(ret, "list xPON devices");
	}
	set_error(0, "success");
	return r.value;
}

static uc_value_t *do_get(uc_vm_t *vm, uc_value_t *target, uint8_t cmd, bool dump)
{
	struct genl_client ctx;
	struct nl_request req;
	struct reply r = { .vm = vm, .cmd = cmd, .array = dump };
	int ret;

	ret = open_client(&ctx);
	if (ret)
		return failure(ret, "open xPON netlink");
	if (dump)
		r.value = ucv_array_new(vm);
	request_init(&ctx, &req, ctx.family_id, cmd, XPON_GENL_VERSION,
		     dump ? NLM_F_DUMP : 0);
	ret = add_dev_target(&req, target);
	if (!ret)
		ret = request_exec(&ctx, &req, true, decode_reply, &r);
	nl_close(&ctx);
	if (ret) {
		ucv_put(r.value);
		return failure(ret, "query xPON device");
	}
	set_error(0, "success");
	return r.value;
}

#define GETTER(name, cmd, dump) \
static uc_value_t *uc_##name(uc_vm_t *vm, size_t nargs) \
{ (void)nargs; return do_get(vm, uc_fn_arg(0), cmd, dump); }

GETTER(dev_get, XPON_CMD_DEV_GET, false)
GETTER(status, XPON_CMD_STATE_GET, false)
GETTER(hw_status, XPON_CMD_HW_STATUS_GET, false)
GETTER(telemetry, XPON_CMD_TELEMETRY_GET, false)
GETTER(crypto, XPON_CMD_CRYPTO_GET, false)
GETTER(ploam_status, XPON_CMD_PLOAM_GET, false)
GETTER(oam_status, XPON_CMD_OAM_GET, false)
GETTER(omci_status, XPON_CMD_OMCI_GET, false)
GETTER(links, XPON_CMD_LINK_GET, true)
GETTER(endpoints, XPON_CMD_ENDPOINT_GET, true)
GETTER(unis, XPON_CMD_UNI_GET, true)
GETTER(tconts, XPON_CMD_TCONT_GET, true)
GETTER(gems, XPON_CMD_GEM_GET, true)

static uc_value_t *uc_mode_set(uc_vm_t *vm, size_t nargs)
{
	struct genl_client ctx;
	struct nl_request req;
	uc_value_t *opts = uc_fn_arg(1);
	uint32_t tech, rx_rate, tx_rate, flags;
	int ret;
	(void)nargs;

	if (ucv_type(opts) != UC_OBJECT ||
	    !number(ucv_object_get(opts, "tech", NULL), UINT8_MAX, &tech))
		return failure(-EINVAL, "invalid mode options");
	ret = open_client(&ctx);
	if (ret)
		return failure(ret, "open xPON netlink");
	request_init(&ctx, &req, ctx.family_id, XPON_CMD_MODE_SET,
		     XPON_GENL_VERSION, 0);
	ret = add_dev_target(&req, uc_fn_arg(0));
	if (!ret) ret = add_u8(&req, XPON_ATTR_TECH, tech);
	if (!ret && number(ucv_object_get(opts, "rx_rate_mbps", NULL), UINT32_MAX, &rx_rate))
		ret = add_u32(&req, XPON_ATTR_RX_RATE_MBPS, rx_rate);
	if (!ret && number(ucv_object_get(opts, "tx_rate_mbps", NULL), UINT32_MAX, &tx_rate))
		ret = add_u32(&req, XPON_ATTR_TX_RATE_MBPS, tx_rate);
	if (!ret && number(ucv_object_get(opts, "flags", NULL), UINT32_MAX, &flags))
		ret = add_u32(&req, XPON_ATTR_MODE_FLAGS, flags);
	if (!ret)
		ret = request_exec(&ctx, &req, false, NULL, NULL);
	nl_close(&ctx);
	if (ret)
		return failure(ret, "set xPON mode");
	set_error(0, "success");
	return ucv_boolean_new(true);
}

static uc_value_t *uc_config_get(uc_vm_t *vm, size_t nargs)
{
	struct genl_client ctx;
	struct nl_request req;
	struct reply r = { .vm = vm, .cmd = XPON_CMD_CONFIG_GET };
	uint32_t key;
	int ret;
	(void)nargs;

	if (!number(uc_fn_arg(1), XPON_CFG_MAX, &key) || !key)
		return failure(-EINVAL, "invalid config key");
	ret = open_client(&ctx);
	if (ret)
		return failure(ret, "open xPON netlink");
	request_init(&ctx, &req, ctx.family_id, XPON_CMD_CONFIG_GET,
		     XPON_GENL_VERSION, 0);
	ret = add_dev_target(&req, uc_fn_arg(0));
	if (!ret) ret = add_u16(&req, XPON_ATTR_CONFIG_KEY, key);
	if (!ret)
		ret = request_exec(&ctx, &req, true, decode_reply, &r);
	nl_close(&ctx);
	if (ret) {
		ucv_put(r.value);
		return failure(ret, "get xPON config");
	}
	set_error(0, "success");
	return r.value;
}

static uc_value_t *uc_config_set(uc_vm_t *vm, size_t nargs)
{
	struct genl_client ctx;
	struct nl_request req;
	uc_value_t *val = uc_fn_arg(2);
	uint32_t key, num;
	uint8_t b;
	int ret;
	(void)nargs;

	if (!number(uc_fn_arg(1), XPON_CFG_MAX, &key) || !key)
		return failure(-EINVAL, "invalid config key");
	ret = open_client(&ctx);
	if (ret)
		return failure(ret, "open xPON netlink");
	request_init(&ctx, &req, ctx.family_id, XPON_CMD_CONFIG_SET,
		     XPON_GENL_VERSION, 0);
	ret = add_dev_target(&req, uc_fn_arg(0));
	if (!ret) ret = add_u16(&req, XPON_ATTR_CONFIG_KEY, key);
	if (!ret) {
		if (ucv_type(val) == UC_INTEGER && number(val, UINT8_MAX, &num)) {
			b = (uint8_t)num;
			ret = add_attr(&req, XPON_ATTR_CONFIG_VALUE, &b, 1);
		} else if (ucv_type(val) == UC_STRING) {
			ret = add_attr(&req, XPON_ATTR_CONFIG_VALUE,
				       ucv_string_get(val),
				       ucv_string_length(val));
		} else if (ucv_type(val) == UC_BOOLEAN) {
			b = ucv_boolean_get(val) ? 1 : 0;
			ret = add_attr(&req, XPON_ATTR_CONFIG_VALUE, &b, 1);
		} else {
			ret = -EINVAL;
		}
	}
	if (!ret)
		ret = request_exec(&ctx, &req, false, NULL, NULL);
	nl_close(&ctx);
	if (ret)
		return failure(ret, "set xPON config");
	set_error(0, "success");
	return ucv_boolean_new(true);
}

static uc_value_t *modify(uc_vm_t *vm, size_t nargs, uint8_t cmd)
{
	struct genl_client ctx;
	struct nl_request req;
	struct reply r = { .vm = vm, .cmd = cmd };
	uc_value_t *opts = uc_fn_arg(1);
	uint32_t id, enabled, queue, set, sets, threshold;
	bool report = cmd != XPON_CMD_LINK_SET;
	int ret;
	(void)nargs;

	if (ucv_type(opts) != UC_OBJECT ||
	    !number(ucv_object_get(opts, "id", NULL), UINT32_MAX, &id) || !id)
		return failure(-EINVAL, "invalid local link ID");
	if (!report) {
		if (!number(ucv_object_get(opts, "enabled", NULL), 1, &enabled))
			return failure(-EINVAL, "enabled must be 0 or 1");
	} else {
		if (!number(ucv_object_get(opts, "queue", NULL), UINT8_MAX, &queue) ||
		    !number(ucv_object_get(opts, "set", NULL), UINT8_MAX, &set))
			return failure(-EINVAL, "invalid REPORT queue or threshold set");
		if (cmd == XPON_CMD_REPORT_SET &&
		    (!number(ucv_object_get(opts, "sets", NULL), UINT8_MAX, &sets) ||
		     !sets || set >= sets ||
		     !number(ucv_object_get(opts, "threshold_tq", NULL), UINT32_MAX,
			     &threshold)))
			return failure(-EINVAL, "invalid REPORT threshold configuration");
	}
	ret = open_client(&ctx);
	if (ret)
		return failure(ret, "open xPON netlink");
	request_init(&ctx, &req, ctx.family_id, cmd, XPON_GENL_VERSION, 0);
	ret = add_dev_target(&req, uc_fn_arg(0));
	if (!ret) ret = add_u32(&req, XPON_ATTR_ID, id);
	if (!ret && !report) ret = add_u8(&req, XPON_ATTR_ENABLED, enabled);
	if (!ret && report) ret = add_u8(&req, XPON_ATTR_QUEUE, queue);
	if (!ret && report) ret = add_u8(&req, XPON_ATTR_REPORT_SET, set);
	if (!ret && cmd == XPON_CMD_REPORT_SET) {
		ret = add_u8(&req, XPON_ATTR_REPORT_SETS, sets);
		if (!ret) ret = add_u32(&req, XPON_ATTR_THRESHOLD_TQ, threshold);
	}
	if (!ret)
		ret = request_exec(&ctx, &req, cmd == XPON_CMD_REPORT_GET,
				   decode_reply, &r);
	nl_close(&ctx);
	if (ret) {
		ucv_put(r.value);
		return failure(ret, "xPON configuration request");
	}
	set_error(0, "success");
	return cmd == XPON_CMD_REPORT_GET ? r.value : ucv_boolean_new(true);
}

static uc_value_t *uc_link_set(uc_vm_t *vm, size_t nargs)
{ return modify(vm, nargs, XPON_CMD_LINK_SET); }
static uc_value_t *uc_report_get(uc_vm_t *vm, size_t nargs)
{ return modify(vm, nargs, XPON_CMD_REPORT_GET); }
static uc_value_t *uc_report_set(uc_vm_t *vm, size_t nargs)
{ return modify(vm, nargs, XPON_CMD_REPORT_SET); }

static uc_value_t *uc_error(uc_vm_t *vm, size_t nargs)
{
	uc_value_t *value = ucv_object_new(vm);
	(void)nargs;
	ucv_object_add(value, "errno", ucv_int64_new(abs(last_error.code)));
	ucv_object_add(value, "message", ucv_string_new(last_error.message));
	return value;
}

static const uc_function_list_t functions[] = {
	{ "error", uc_error },
	{ "family", uc_family },
	{ "devices", uc_devices },
	{ "dev_get", uc_dev_get },
	{ "status", uc_status },
	{ "hw_status", uc_hw_status },
	{ "telemetry", uc_telemetry },
	{ "crypto", uc_crypto },
	{ "ploam_status", uc_ploam_status },
	{ "oam_status", uc_oam_status },
	{ "omci_status", uc_omci_status },
	{ "mode_set", uc_mode_set },
	{ "config_get", uc_config_get },
	{ "config_set", uc_config_set },
	{ "links", uc_links },
	{ "endpoints", uc_endpoints },
	{ "unis", uc_unis },
	{ "tconts", uc_tconts },
	{ "gems", uc_gems },
	{ "link_set", uc_link_set },
	{ "report_get", uc_report_get },
	{ "report_set", uc_report_set },
};

void uc_module_init(uc_vm_t *vm, uc_value_t *scope)
{
	(void)vm;
	uc_function_list_register(scope, functions);
}
