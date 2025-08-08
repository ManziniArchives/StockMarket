const socket = io();

const stockSymbolInput = document.getElementById('stock-symbol');
const addStockButton = document.getElementById('add-stock');
const stockList = document.getElementById('stock-list');
const chartCanvas = document.getElementById('chart');

const stocks = [];
let chart;

addStockButton.addEventListener('click', () => {
  const symbol = stockSymbolInput.value.trim();
  if (symbol && !stocks.includes(symbol)) {
    socket.emit('addStock', symbol);
    stocks.push(symbol);
    stockSymbolInput.value = '';
  }
});

socket.on('updateStocks', (updatedStocks) => {
  stocks.splice(0, stocks.length, ...updatedStocks);
  renderStockList();
  fetchStockData();
});

function renderStockList() {
  stockList.innerHTML = '';
  stocks.forEach((symbol, index) => {
    const stockItem = document.createElement('div');
    stockItem.textContent = symbol;
    const removeButton = document.createElement('button');
    removeButton.textContent = 'Remove';
    removeButton.addEventListener('click', () => {
      socket.emit('removeStock', symbol);
    });
    stockItem.appendChild(removeButton);
    stockList.appendChild(stockItem);
  });
}

async function fetchStockData() {
  const promises = stocks.map(async (symbol) => {
    const response = await fetch(`https://www.alphavantage.co/query?function=TIME_SERIES_INTRADAY&symbol=${symbol}&interval=5min&apikey=YOUR_API_KEY`);
    const data = await response.json();
    return data['Time Series (5min)'];
  });

  const results = await Promise.all(promises);
  const labels = [];
  const datasets = [];

  results.forEach((data, index) => {
    const symbol = stocks[index];
    const times = Object.keys(data);
    const prices = times.map(time => parseFloat(data[time]['4. close']));
    labels.push(...times);
    datasets.push({
      label: symbol,
      data: prices,
      borderColor: `hsl(${Math.random() * 360}, 100%, 50%)`,
      fill: false
    });
  });

  if (chart) {
    chart.data.labels = labels;
    chart.data.datasets = datasets;
    chart.update();
  } else {
    chart = new Chart(chartCanvas, {
      type: 'line',
      data: {
        labels: labels,
        datasets: datasets
      },
      options: {
        responsive: true,
        scales: {
          x: {
            type: 'time',
            time: {
              unit: 'minute'
            }
          }
        }
      }
    });
  }
}

socket.on('connect', () => {
  socket.emit('getStocks');
});

socket.on('stocks', (stocks) => {
  renderStockList();
  fetchStockData();
});