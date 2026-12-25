const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

const twoDigits = (value: number): string => String(value).padStart(2, "0");

/** "1:02:03", or "2:03" under an hour; never negative. */
export const formatDuration = (seconds: number): string => {
  const total = Math.max(0, Math.ceil(seconds));
  const hours = Math.floor(total / SECONDS_PER_HOUR);
  const minutes = Math.floor((total % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const rest = twoDigits(total % SECONDS_PER_MINUTE);
  return hours > 0
    ? `${hours}:${twoDigits(minutes)}:${rest}`
    : `${minutes}:${rest}`;
};
