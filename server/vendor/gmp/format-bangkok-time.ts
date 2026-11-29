const bangkokTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'medium',
  timeZone: 'Asia/Bangkok',
});

export function formatBangkokTime(utcTimestamp: string): string {
  return bangkokTime.format(new Date(utcTimestamp));
}
