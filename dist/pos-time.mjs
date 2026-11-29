const bangkokTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "medium",
  timeZone: "Asia/Bangkok"
});
function formatBangkokTime(utcTimestamp) {
  return bangkokTime.format(new Date(utcTimestamp));
}
export {
  formatBangkokTime
};
