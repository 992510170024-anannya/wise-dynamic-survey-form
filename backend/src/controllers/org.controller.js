const db = require('../db');
const { getAllOrganizations, buildOrgTree, getAccessibleOrgIds } = require('../utils/orgHierarchy');
const { sendSuccess, sendError } = require('../utils/response');

const getOrgs = async (req, res) => {
  try {
    const user = req.user;
    const orgs = await getAllOrganizations();

    const accessibleIds = await getAccessibleOrgIds(user);

    const filtered = orgs.filter((o) => accessibleIds.includes(o.org_id));

    const tree = buildOrgTree(filtered, null);

    return sendSuccess(res, { tree, list: filtered });
  } catch (err) {
    console.error(err);
    return sendError(res, 'ORG_FETCH_ERROR', 'Error fetching organizations', 500);
  }
};

module.exports = { getOrgs };
