import React, { useState, useEffect, useMemo, useRef } from 'react';
import PropTypes from 'prop-types';
import { useTradingViewChart } from '../hooks/useTradingViewChart';
import { useFetchChartData } from '../hooks/useFetchChartData';
import { CHART_DAYS, useChartStyles } from '../constants/chartConfig';
import { Button, IconButton, Tooltip as MuiTooltip, CircularProgress, Menu, MenuItem, makeStyles } from '@material-ui/core';
import { Fullscreen, FullscreenExit, GetApp, Timeline, CameraAlt, ShowChart, BarChart, Settings } from '@material-ui/icons';
import { AreaSeries, LineSeries } from 'lightweight-charts';

const SERIES_MAP = {
  Area: AreaSeries,
  Line: LineSeries,
  Step: LineSeries,
};

/**
 * USDCChart component
 * @param {Object} props
 * @param {Function} props.fetchData - async function(days) => [{ time, value }]
 */
export const USDCChart = ({ fetchData }) => {
  const classes = useChartStyles({ height: 500 });
  const [selectedRange, setSelectedRange] = useState(CHART_DAYS[0]);
  const [seriesType, setSeriesType] = useState('Area');
  const [anchorEl, setAnchorRef] = useState(null); // For chart type menu
  const [showSMA, setShowSMA] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const chartContainerRef = useRef(null);
  const fullscreenRef = useRef(null);

  const { data: chartData, loading, error, retry } = useFetchChartData(fetchData, selectedRange.value);

  // Calculate SMA (Simple Moving Average) - Period 14
  const smaData = useMemo(() => {
    if (!showSMA || chartData.length < 14) return [];
    const sma = [];
    for (let i = 13; i < chartData.length; i++) {
      const sum = chartData.slice(i - 13, i + 1).reduce((acc, val) => acc + val.value, 0);
      sma.push({ time: chartData[i].time, value: sum / 14 });
    }
    return sma;
  }, [chartData, showSMA]);

  const { chartRef } = useTradingViewChart({
    containerRef: chartContainerRef,
    data: chartData,
    smaData: smaData,
    height: 500,
    seriesType: SERIES_MAP[seriesType],
    lineType: seriesType === 'Step' ? 1 : 0, // Step uses LineSeries with lineType: 1
  });

  const handleTypeChange = (type) => {
    setSeriesType(type);
    setAnchorRef(null); // Close menu
  };

  const exportImage = () => {
    if (!chartRef.current) return;
    const canvas = chartRef.current.takeScreenshot();
    const dataURL = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `cyrion-chart-${selectedRange.label}.png`;
    link.href = dataURL;
    link.click();
  };

  const exportCSV = () => {
    const csv = "Time,Price\n" + chartData.map(d => `${new Date(d.time * 1000).toISOString()},${d.value}`).join("\n");
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'usdc_data.csv';
    a.click();
  };

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!fullscreenRef.current) return;
    if (!document.fullscreenElement) {
      fullscreenRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <div ref={fullscreenRef} className={classes.root}>
      {/* Time Range Buttons */}
      <div className={classes.toolbar}>
        {CHART_DAYS.map((range) => (
          <Button
            key={range.label}
            onClick={() => setSelectedRange(range)}
            className={classes.rangeButton}
            style={{
              backgroundColor: range.value === selectedRange.value ? '#f7d74f' : '#2b2b2b',
              color: range.value === selectedRange.value ? '#000' : '#fff',
            }}
          >
            {range.label}
          </Button>
        ))}
        
        <div style={{ flex: 1 }} />

        <MuiTooltip title="Toggle SMA (14)">
          <IconButton 
            onClick={() => setShowSMA(!showSMA)} 
            style={{ color: showSMA ? '#2196f3' : '#666' }}
          >
            <Timeline />
          </IconButton>
        </MuiTooltip>

        <MuiTooltip title="Chart Type">
          <IconButton data-testid="chart-settings-button" onClick={(e) => setAnchorRef(e.currentTarget)} style={{ color: '#fff' }}>
            <Settings />
          </IconButton>
        </MuiTooltip>
        <Menu
          anchorEl={anchorEl}
          keepMounted
          open={Boolean(anchorEl)}
          onClose={() => setAnchorRef(null)}
          disablePortal
          PaperProps={{ style: { backgroundColor: '#14161a', color: '#fff', zIndex: 1301 }}} 
        >
          <MenuItem onClick={() => handleTypeChange('Area')} selected={seriesType === 'Area'}>Area Chart</MenuItem>
          <MenuItem onClick={() => handleTypeChange('Line')} selected={seriesType === 'Line'}>Line Chart</MenuItem>
          <MenuItem onClick={() => handleTypeChange('Step')} selected={seriesType === 'Step'}>Step Line Chart</MenuItem>
        </Menu>

        <MuiTooltip title="Save Image">
          <IconButton onClick={exportImage} style={{ color: '#fff' }}>
            <CameraAlt />
          </IconButton>
        </MuiTooltip>

        <MuiTooltip title="Export CSV">
          <IconButton onClick={exportCSV} style={{ color: '#fff' }}>
            <GetApp />
          </IconButton>
        </MuiTooltip>

        <MuiTooltip title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}>
          <IconButton onClick={toggleFullscreen} style={{ color: '#fff' }}>
            {isFullscreen ? <FullscreenExit /> : <Fullscreen />}
          </IconButton>
        </MuiTooltip>
      </div>

      <div className={classes.chartWrapper}>
        {loading && (
          <div className={classes.overlay}>
            <CircularProgress style={{ color: '#f7d74f' }} />
          </div>
        )}
        
        {error && (
          <div className={classes.overlay} style={{ color: '#ff4444' }}>
            {error}
            <br />
            <Button onClick={retry} style={{ color: '#f7d74f' }}>Retry</Button>
          </div>
        )}

        <div 
          data-testid="tradingview-container"
          ref={chartContainerRef}
          style={{ 
            width: '100%', 
            height: '100%', 
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '8px',
            opacity: loading || error ? 0.3 : 1,
            transition: 'opacity 0.3s'
          }} 
        />
      </div>
    </div>
  );
};

USDCChart.propTypes = {
  fetchData: PropTypes.func.isRequired,
};