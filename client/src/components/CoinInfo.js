import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import {
  CircularProgress,
  createTheme,
  Button,
  ThemeProvider,
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
} from "@material-ui/core";
import { Timeline, Settings, CameraAlt, GetApp, Fullscreen, FullscreenExit } from "@material-ui/icons";
import { useFetchChartData } from "../hooks/useFetchChartData";
import { CHART_DAYS, useChartStyles } from "../constants/chartConfig";
import { useTradingViewChart } from "../hooks/useTradingViewChart";
import { CryptoState } from "../CryptoContext";
import { cryptoAPI } from "../services/api";
import { AreaSeries, LineSeries } from 'lightweight-charts';

const CoinInfo = ({ coin }) => {
  const [historicData, setHistoricData] = useState();
  const [days, setDays] = useState(1);
  const [seriesType, setSeriesType] = useState('Area');
  const [showSMA, setShowSMA] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef(null);
  const chartContainerRef = useRef(null);
  const { currency, setAlert } = CryptoState();
  const classes = useChartStyles();

  // Consolidate fetching logic to prevent redundant/failing requests
  const fetchFn = useCallback((d) => cryptoAPI.getHistoricalChart(coin.id, d, currency), [coin.id, currency]);
  const { data: rawData, loading, error, retry } = useFetchChartData(fetchFn, days);

  useEffect(() => {
    if (rawData?.data?.prices) setHistoricData(rawData.data.prices);
  }, [rawData]);

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Format data for TradingView (requires seconds and value object)
  const formattedData = useMemo(() => {
    if (!historicData) return [];
    const baseData = historicData
      .map((coin) => ({
        time: Math.floor(coin[0] / 1000), 
        value: coin[1],
      }))
      .sort((a, b) => a.time - b.time); // Ensure ascending order for TradingView
    return baseData;
  }, [historicData]);

  // Calculate SMA
  const smaData = useMemo(() => {
    if (!showSMA || !historicData || historicData.length < 14) return [];
    const prices = historicData.map(d => d[1]);
    const sma = [];
    for (let i = 13; i < prices.length; i++) {
      const sum = prices.slice(i - 13, i + 1).reduce((acc, val) => acc + val, 0);
      sma.push({ time: Math.floor(historicData[i][0] / 1000), value: sum / 14 });
    }
    return sma;
  }, [historicData, showSMA]);

  const { chartRef } = useTradingViewChart({
    containerRef: chartContainerRef,
    data: formattedData,
    smaData: smaData,
    height: 400,
    seriesType: seriesType === 'Area' ? AreaSeries :  LineSeries,
    lineType: seriesType === 'Step' ? 1 : 0,
    currency: currency
  });

  const exportImage = () => {
    if (!chartRef.current) return;
    const canvas = chartRef.current.takeScreenshot();
    const link = document.createElement('a');
    link.download = `${coin.name}-chart.png`;
    link.href = canvas.toDataURL();
    link.click();
  };

  const exportCSV = () => {
    if (!historicData) return;
    const csv = "Time,Price\n" + historicData.map(d => `${new Date(d[0]).toISOString()},${d[1]}`).join("\n");
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${coin.id}-data.csv`;
    a.click();
  };

  const darkTheme = createTheme({
    palette: {
      primary: {
        main: "#fff",
      },
      type: "dark",
    },
  });

  return (
    <ThemeProvider theme={darkTheme}>
      <div className={classes.root} ref={containerRef}>
        {/* Control Toolbar */}
        <div className={classes.toolbar}>
          {CHART_DAYS.map((day) => (
            <Button
              key={day.value}
              onClick={() => setDays(day.value)}
              variant={day.value === days ? "contained" : "outlined"}
              style={{
                backgroundColor: day.value === days ? "#f7d74f" : "transparent",
                color: day.value === days ? "#000" : "#f7d74f",
                borderColor: "#f7d74f",
                marginRight: "5px",
                textTransform: "none",
              }}
            >
              {day.label}
            </Button>
          ))}

          <div style={{ flex: 1 }} />

          <Tooltip title="Toggle SMA (14)">
            <IconButton onClick={() => setShowSMA(!showSMA)} style={{ color: showSMA ? '#2196f3' : '#666' }}>
              <Timeline />
            </IconButton>
          </Tooltip>

          <Tooltip title="Chart Type">
            <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} style={{ color: '#fff' }}>
              <Settings />
            </IconButton>
          </Tooltip>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={() => setAnchorEl(null)}
            disablePortal
            keepMounted
            PaperProps={{ style: { backgroundColor: '#14161a', color: '#fff', zIndex: 1301 }}}
          >
            <MenuItem onClick={() => { setSeriesType('Area'); setAnchorEl(null); }}>Area</MenuItem>
            <MenuItem onClick={() => { setSeriesType('Line'); setAnchorEl(null); }}>Line</MenuItem>
            <MenuItem onClick={() => { setSeriesType('Step'); setAnchorEl(null); }}>Step Line</MenuItem>
          </Menu>

          <Tooltip title="Export CSV">
            <IconButton onClick={exportCSV} style={{ color: '#fff' }}>
              <GetApp />
            </IconButton>
          </Tooltip>

          <Tooltip title="Save Image">
            <IconButton onClick={exportImage} style={{ color: '#fff' }}>
              <CameraAlt />
            </IconButton>
          </Tooltip>

          <Tooltip title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}>
            <IconButton 
              onClick={() => {
                if (!document.fullscreenElement) containerRef.current.requestFullscreen();
                else document.exitFullscreen();
              }} 
              style={{ color: '#fff' }}
            >
              {isFullscreen ? <FullscreenExit /> : <Fullscreen />}
            </IconButton>
          </Tooltip>
        </div>

        <div className={classes.chartWrapper}>
          {!historicData && (
            <div className={classes.overlay}>
              <CircularProgress style={{ color: "gold" }} size={100} thickness={2} />
            </div>
          )}
          {/* Container must always be in the DOM for the hook to find it on mount */}
          <div 
            ref={chartContainerRef}
            style={{ 
              width: "100%", 
              height: "100%", 
              opacity: !historicData ? 0.2 : 1,
              transition: "opacity 0.3s"
            }} 
          />
        </div>
      </div>
    </ThemeProvider>
  );
};
export default CoinInfo;
