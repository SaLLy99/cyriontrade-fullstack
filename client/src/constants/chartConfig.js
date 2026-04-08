import { makeStyles } from '@material-ui/core/styles';

// Chart configuration constants
export const DEFAULT_CHART_HEIGHT = 400;
export const DEFAULT_CHART_WIDTH = 800;
export const MIN_POINTS_FOR_AUTO_FIT = 10;

export const CHART_THEME = {
  background: '#1b1b1b',
  text: '#ffffff',
  border: '#2b2b2b',
  gridVisible: 'rgba(43, 43, 43, 0.5)',
  gridHidden: 'rgba(0,0,0,0)',
};

export const SERIES_COLORS = {
  primary: '#f7d74f',
  primaryAreaTop: 'rgba(247, 215, 79, 0.3)',
  primaryAreaBottom: 'rgba(247, 215, 79, 0)',
  sma: '#2196f3',
  candleUp: '#0ecb81',
  candleDown: '#f6465d',
  candleWick: '#d1d4dc',
  volume: 'rgba(238, 188, 29, 0.3)',
};

export const useChartStyles = makeStyles((theme) => ({
  root: {
    background: CHART_THEME.background,
    padding: '20px',
    borderRadius: '12px',
    width: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  toolbar: {
    display: 'flex',
    width: "100%",
    marginBottom: '30px',
    gap: '8px',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: "flex-end",
    padding: "0 20px",
    position: "relative",
  },
  rangeButton: {
    padding: '6px 12px',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  chartWrapper: {
    position: 'relative',
    width: '100%',
    height: (props) => props?.height || DEFAULT_CHART_HEIGHT,
  },
  overlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    zIndex: 10,
    textAlign: 'center',
  },
}));

export const CHART_DAYS = [
  {
    label: "24 Hours",
    value: 1,
  },
  {
    label: "30 Days",
    value: 30,
  },
  {
    label: "3 Months",
    value: 90,
  },
  {
    label: "1 Year",
    value: 365,
  },
];
