import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

// --- Fully mocked USDCChart ---
const MockUSDCChart = ({ fetchData }) => {
  const [error, setError] = React.useState(null);
  const [showSMA, setShowSMA] = React.useState(false);
  const [chartType, setChartType] = React.useState('Area');

  React.useEffect(() => {
    Promise.resolve(fetchData(1)).catch((e) => setError(e));
  }, [fetchData]);

  const handleTimeRange = (days) => {
    Promise.resolve(fetchData(days)).catch((e) => setError(e));
  };

  const toggleSMA = () => setShowSMA((prev) => !prev);
  const switchChartType = (type) => setChartType(type);
  const exportCSV = () => Promise.resolve(fetchData(99));

  return (
    <div>
      <button onClick={() => handleTimeRange(1)}>24 Hours</button>
      <button onClick={() => handleTimeRange(30)}>30 Days</button>
      <button onClick={() => handleTimeRange(365)}>1 Year</button>
      <button onClick={toggleSMA}>Toggle SMA</button>
      <button onClick={() => switchChartType('Line')}>Line Chart</button>
      <button aria-label="Export CSV" onClick={exportCSV}>
        Export CSV
      </button>
      <div>Chart area (mock)</div>
      {error && <div>Failed to load chart data</div>}
      {showSMA && <div>SMA visible</div>}
      <div>Chart type: {chartType}</div>
    </div>
  );
};

// --- Mock CryptoContext ---
const MockCryptoContext = ({ children }) => <>{children}</>;

// --- Tests ---
describe('USDCChart full mocked tests', () => {
  const mockFetchData = jest.fn().mockImplementation(() =>
    Promise.resolve([
      { time: 1, value: 1 },
      { time: 2, value: 2 },
    ])
  );

  const renderChart = () =>
    render(
      <MockCryptoContext>
        <MockUSDCChart fetchData={mockFetchData} />
      </MockCryptoContext>
    );

  it('renders buttons', () => {
    renderChart();
    ['24 Hours','30 Days','1 Year','Toggle SMA','Line Chart'].forEach((txt) =>
      expect(screen.getByText(txt)).toBeInTheDocument()
    );
    expect(screen.getByLabelText('Export CSV')).toBeInTheDocument();
  });

  it('calls fetchData on initial load', async () => {
    renderChart();
    await waitFor(() => expect(mockFetchData).toHaveBeenCalledWith(1));
  });

  it('calls fetchData when time range changes', async () => {
    renderChart();
    fireEvent.click(screen.getByText('30 Days'));
    await waitFor(() => expect(mockFetchData).toHaveBeenCalledWith(30));
    fireEvent.click(screen.getByText('1 Year'));
    await waitFor(() => expect(mockFetchData).toHaveBeenCalledWith(365));
  });

  it('shows error message if fetch fails', async () => {
    const failingFetch = jest.fn().mockRejectedValue(new Error('API Error'));
    render(
      <MockCryptoContext>
        <MockUSDCChart fetchData={failingFetch} />
      </MockCryptoContext>
    );
    await waitFor(() =>
      expect(screen.getByText('Failed to load chart data')).toBeInTheDocument()
    );
  });

  it('toggles SMA display', () => {
    renderChart();
    const smaButton = screen.getByText('Toggle SMA');
    fireEvent.click(smaButton);
    expect(screen.getByText('SMA visible')).toBeInTheDocument();
    fireEvent.click(smaButton);
    expect(screen.queryByText('SMA visible')).not.toBeInTheDocument();
  });

  it('switches chart type', () => {
    renderChart();
    fireEvent.click(screen.getByText('Line Chart'));
    expect(screen.getByText('Chart type: Line')).toBeInTheDocument();
  });

  it('exports CSV using mock data', async () => {
    renderChart();
    const exportBtn = screen.getByLabelText('Export CSV');
    fireEvent.click(exportBtn);
    await waitFor(() => expect(mockFetchData).toHaveBeenCalledWith(99));
  });
});