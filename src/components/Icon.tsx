// Iconos Material Symbols (Rounded, Apache-2.0), incrustados en el código para que funcionen sin conexión.
import home from '@material-symbols/svg-400/rounded/home.svg?raw';
import homeFill from '@material-symbols/svg-400/rounded/home-fill.svg?raw';
import calendar from '@material-symbols/svg-400/rounded/calendar_month.svg?raw';
import calendarFill from '@material-symbols/svg-400/rounded/calendar_month-fill.svg?raw';
import chart from '@material-symbols/svg-400/rounded/bar_chart.svg?raw';
import chartFill from '@material-symbols/svg-400/rounded/bar_chart-fill.svg?raw';
import description from '@material-symbols/svg-400/rounded/description.svg?raw';
import descriptionFill from '@material-symbols/svg-400/rounded/description-fill.svg?raw';
import settings from '@material-symbols/svg-400/rounded/settings.svg?raw';
import settingsFill from '@material-symbols/svg-400/rounded/settings-fill.svg?raw';
import add from '@material-symbols/svg-400/rounded/add.svg?raw';
import check from '@material-symbols/svg-400/rounded/check.svg?raw';
import arrowBack from '@material-symbols/svg-400/rounded/arrow_back.svg?raw';
import chevronLeft from '@material-symbols/svg-400/rounded/chevron_left.svg?raw';
import chevronRight from '@material-symbols/svg-400/rounded/chevron_right.svg?raw';
import medication from '@material-symbols/svg-400/rounded/medication.svg?raw';
import edit from '@material-symbols/svg-400/rounded/edit.svg?raw';
import del from '@material-symbols/svg-400/rounded/delete.svg?raw';
import share from '@material-symbols/svg-400/rounded/share.svg?raw';
import download from '@material-symbols/svg-400/rounded/download.svg?raw';
import upload from '@material-symbols/svg-400/rounded/upload.svg?raw';
import bedtime from '@material-symbols/svg-400/rounded/bedtime.svg?raw';
import close from '@material-symbols/svg-400/rounded/close.svg?raw';
import list from '@material-symbols/svg-400/rounded/list.svg?raw';
import event from '@material-symbols/svg-400/rounded/event.svg?raw';
import table from '@material-symbols/svg-400/rounded/table_chart.svg?raw';
import info from '@material-symbols/svg-400/rounded/info.svg?raw';
import warning from '@material-symbols/svg-400/rounded/warning.svg?raw';
import neurology from '@material-symbols/svg-400/rounded/neurology.svg?raw';
import logout from '@material-symbols/svg-400/rounded/logout.svg?raw';
import checkCircle from '@material-symbols/svg-400/rounded/check_circle.svg?raw';
import schedule from '@material-symbols/svg-400/rounded/schedule.svg?raw';
import history from '@material-symbols/svg-400/rounded/history.svg?raw';
import mail from '@material-symbols/svg-400/rounded/mail.svg?raw';

const ICONS = {
  home, homeFill, calendar, calendarFill, chart, chartFill, description, descriptionFill, settings, settingsFill,
  add, check, arrowBack, chevronLeft, chevronRight, medication, edit, del, share, download, upload, bedtime,
  close, list, event, table, info, warning, neurology, logout, checkCircle, schedule, history, mail,
};

export type IconName = keyof typeof ICONS;

// Quita width/height fijos para que el tamaño lo marque el CSS.
const clean = (svg: string) => svg.replace(/ width="\d+" height="\d+"/, ' aria-hidden="true" focusable="false"');
const CACHE = new Map<string, string>();

export function Icon({ name, size = 24, className = '' }: { name: IconName; size?: number; className?: string }) {
  let html = CACHE.get(name);
  if (!html) {
    html = clean(ICONS[name]);
    CACHE.set(name, html);
  }
  return <span className={`icon ${className}`} style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: html }} />;
}
