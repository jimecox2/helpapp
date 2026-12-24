import {
  Activity, AlertOctagon, CalendarCheck, CalendarRange, CircleDot, ClipboardList, DollarSign, FilePenLine, FolderTree, GanttChart, Gauge, GitCompare,
  Grid3X3, Layers, LayoutGrid, ListChecks, ListTree, Network, PieChart, Route, Scale, ShieldAlert, SlidersHorizontal, Table, Target, Users,
} from 'lucide-react'

const ICONS = {
  Activity, AlertOctagon, CalendarCheck, CalendarRange, CircleDot, ClipboardList, DollarSign, FilePenLine, FolderTree, GanttChart, Gauge, GitCompare,
  Grid3X3, Layers, LayoutGrid, ListChecks, ListTree, Network, PieChart, Route, Scale, ShieldAlert, SlidersHorizontal, Table, Target, Users,
}

/** The icon named in lib/reports/reportList.js. */
export const reportIcon = report => ICONS[report.icon]
