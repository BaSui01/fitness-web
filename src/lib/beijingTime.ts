export const BEIJING_TIMEZONE = 'Asia/Shanghai';

export interface BeijingDateParts {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  second: string;
  weekday: string;
}

const partsFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: BEIJING_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  weekday: 'short',
  hourCycle: 'h23',
});

const WEEKDAY_MAP: Record<string, string> = {
  周一: '周一',
  周二: '周二',
  周三: '周三',
  周四: '周四',
  周五: '周五',
  周六: '周六',
  周日: '周日',
  星期一: '周一',
  星期二: '周二',
  星期三: '周三',
  星期四: '周四',
  星期五: '周五',
  星期六: '周六',
  星期日: '周日',
  星期天: '周日',
};

export function getBeijingParts(date: Date = new Date()): BeijingDateParts {
  const parts = partsFormatter.formatToParts(date);
  const lookup: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      lookup[part.type] = part.value;
    }
  }
  const hour = lookup.hour === '24' ? '00' : (lookup.hour ?? '00');
  const rawWeekday = lookup.weekday ?? '';
  return {
    year: lookup.year ?? '2026',
    month: lookup.month ?? '01',
    day: lookup.day ?? '01',
    hour,
    minute: lookup.minute ?? '00',
    second: lookup.second ?? '00',
    weekday: WEEKDAY_MAP[rawWeekday] ?? rawWeekday,
  };
}

/** Returns YYYY-MM-DD strictly in Asia/Shanghai (UTC+8). */
export function getBeijingDateKey(date: Date = new Date()): string {
  const p = getBeijingParts(date);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Returns HH:mm strictly in Asia/Shanghai (UTC+8). */
export function getBeijingTimeHHMM(date: Date = new Date()): string {
  const p = getBeijingParts(date);
  return `${p.hour}:${p.minute}`;
}

/** Returns YYYY-MM-DD HH:mm:ss strictly in Asia/Shanghai (UTC+8). */
export function getBeijingTimestamp(date: Date = new Date()): string {
  const p = getBeijingParts(date);
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}

export interface BeijingClockDisplay {
  dateKey: string;
  dateDot: string;
  shortDate: string;
  weekday: string;
  timeStr: string;
}

export function getBeijingClockDisplay(date: Date = new Date()): BeijingClockDisplay {
  const p = getBeijingParts(date);
  return {
    dateKey: `${p.year}-${p.month}-${p.day}`,
    dateDot: `${p.year}.${p.month}.${p.day}`,
    shortDate: `${p.month}/${p.day}`,
    weekday: p.weekday,
    timeStr: `${p.hour}:${p.minute}:${p.second}`,
  };
}

/** Formats a YYYY-MM-DD Beijing date key as MM/DD for compact charts and tags. */
export function formatShortBeijingDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[1]}/${parts[2]}`;
}

/** Formats a YYYY-MM-DD Beijing date key as YYYY年MM月DD日. */
export function formatChineseBeijingDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[0]}年${Number(parts[1])}月${Number(parts[2])}日`;
}

/** Computes a Beijing YYYY-MM-DD date offset by deltaDays (Asia/Shanghai has no DST). */
export function getBeijingDateOffset(deltaDays: number, baseDate: Date = new Date()): string {
  const shifted = new Date(baseDate.getTime() + deltaDays * 86_400_000);
  return getBeijingDateKey(shifted);
}
