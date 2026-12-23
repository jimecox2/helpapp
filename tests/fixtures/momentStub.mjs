// tbrunp imports `now` from moment, which its bundler allows and node does not.
import moment from 'moment'
export default moment
export const now = moment.now
