import { useEffect, useRef } from 'react';
import { 
  createChart, 
  ColorType, 
  AreaSeries, 
  LineSeries, 
  CrosshairMode 
} from 'lightweight-charts';
import { 
  DEFAULT_CHART_HEIGHT, 
  DEFAULT_CHART_WIDTH, 
  MIN_POINTS_FOR_AUTO_FIT, 
  CHART_THEME, 
  SERIES_COLORS 
} from '../constants/chartConfig';

/**
 * Custom hook to create and manage a Lightweight Chart
 */
export const useTradingViewChart = ({ 
  containerRef, 
  data, 
  smaData, 
  width, 
  height = DEFAULT_CHART_HEIGHT, 
  showGrid = true, 
  crosshair = true, 
  seriesType = AreaSeries, // Default to Area
  lineType = 0, // 0: Simple, 1: Step
  currency = 'USD'
}) => {
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const smaSeriesRef = useRef(null);

  // Effect 1: Chart Instance Lifecycle
  useEffect(() => {
    if (!containerRef?.current) return;

    const container = containerRef.current;

    const chart = createChart(container, {
      width: width || container.clientWidth || DEFAULT_CHART_WIDTH,
      height: height,
      layout: {
        background: { type: ColorType.Solid, color: CHART_THEME.background },
        textColor: CHART_THEME.text,
      },
      grid: {
        vertLines: { color: showGrid ? CHART_THEME.gridVisible : CHART_THEME.gridHidden },
        horzLines: { color: showGrid ? CHART_THEME.gridVisible : CHART_THEME.gridHidden },
      },
      rightPriceScale: { borderColor: CHART_THEME.border },
      timeScale: {
        borderColor: CHART_THEME.border,
        timeVisible: true,
        secondsVisible: false,
      },
      localization: {
        priceFormatter: (price) => 
          new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(price),
      },
      crosshair: {
        mode: crosshair ? CrosshairMode.Normal : CrosshairMode.Hidden,
      },
      handleScale: {
        axisPressedMouseMove: true,
      },
    });

    // Add SMA Series (Line)
    const smaSeries = chart.addSeries(LineSeries, {
      color: SERIES_COLORS.sma,
      lineWidth: 2,
      title: 'SMA',
      visible: !!(smaData && smaData.length > 0)
    });

    if (smaData && smaData.length > 0) {
      smaSeries.setData(smaData);
    }

    chartRef.current = chart;
    smaSeriesRef.current = smaSeries;

    // Use ResizeObserver for high-performance layout detection (Senior Level)
    const resizeObserver = new ResizeObserver((entries) => {
      if (entries.length === 0 || !chartRef.current) return;
      const { width, height } = entries[0].contentRect;
      chartRef.current.applyOptions({ width, height });
    });

    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
      smaSeriesRef.current = null;
    };
  }, [containerRef]);

  // Effect 2: Manage Main Series Type (Reuse Chart Instance)
  useEffect(() => {
    if (!chartRef.current) return;

    if (seriesRef.current) {
      chartRef.current.removeSeries(seriesRef.current);
    }

    const seriesOptions = {
      lineWidth: 2,
      ...(seriesType === AreaSeries && {
        lineColor: SERIES_COLORS.primary,
        topColor: SERIES_COLORS.primaryAreaTop,
        bottomColor: SERIES_COLORS.primaryAreaBottom,
      }),
      ...(seriesType === LineSeries && { 
        color: SERIES_COLORS.primary,
        lineType: lineType,
      }),
     
    };

    seriesRef.current = chartRef.current.addSeries(seriesType, seriesOptions);
    if (data && data.length > 0) seriesRef.current.setData(data);
  }, [seriesType, lineType, data]);

  useEffect(() => {
    if (!chartRef.current) return;

    chartRef.current.applyOptions({
      width: width || containerRef?.current?.clientWidth || DEFAULT_CHART_WIDTH,
      height,
      grid: {
        vertLines: { color: showGrid ? CHART_THEME.gridVisible : CHART_THEME.gridHidden },
        horzLines: { color: showGrid ? CHART_THEME.gridVisible : CHART_THEME.gridHidden },
      },
      crosshair: {
        mode: crosshair ? CrosshairMode.Normal : CrosshairMode.Hidden,
      },
      localization: {
        priceFormatter: (price) => 
          new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(price),
      },
    });
  }, [height, width, showGrid, crosshair, currency]);

  useEffect(() => {
    if (seriesRef.current && data && data.length > 0) {
      seriesRef.current.setData(data);
      if (chartRef.current && data.length >= MIN_POINTS_FOR_AUTO_FIT) { 
        chartRef.current.timeScale().fitContent();
      }
    }
    if (smaSeriesRef.current && smaData) {
      smaSeriesRef.current.setData(smaData);
      smaSeriesRef.current.applyOptions({ visible: smaData.length > 0 });
    }
  }, [data, smaData]);

  return { chartRef, seriesRef, smaSeriesRef, chartInstance: chartRef.current };
};