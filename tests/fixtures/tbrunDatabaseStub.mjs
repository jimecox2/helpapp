// An in-memory stand-in for tbrunp scripts/tbdatabaseasync.js, so its resource code can run in node.
const db = () => globalThis.tbrunStores
export const getAllByStoreAsync = async store => db()[store] || []
export const getMultipleRowsByStoreByIndexAsync = async (store, index, value) => (db()[store] || []).filter(r => r[index] === value)
export const getOneRowByStoreByIndexAsync = async (id, index, store) => (db()[store] || []).find(r => r[index] === id)
export const deleteDataByStoreAsync = async store => { db()[store] = [] }
export const batchWriteResCalcs2 = async rows => { db().tbResCalcs2 = rows }
export const createTbResCalcsUsageRow = row => { db().tbResCalcsUsage.push(row) }
export const generateTbMdJoinedObjectsAsync = async (tbType, apStatusDate) => db().tbTimebars.filter(r => r.tbType === tbType).map(r => ({ ...r, apStatusDate }))
export const createSplitAllocHoursWeekly = null
export const openIDBGetStoreAsync = async () => ({ put: () => { const request = {}; queueMicrotask(() => request.onsuccess()); return request } })
