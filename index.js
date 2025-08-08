const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

app.use(bodyParser.json());
app.use(express.static('public'));

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/stockMarket', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 30000 // 30 seconds
}).then(() => {
  console.log('Connected to MongoDB');
}).catch(err => {
  console.error('Failed to connect to MongoDB:', err);
});

const StockSchema = new mongoose.Schema({ symbol: String });
const Stock = mongoose.model('Stock', StockSchema);

// Root route handler
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

io.on('connection', (socket) => {
  console.log('New client connected');

  socket.on('getStocks', async () => {
    try {
      const stocks = await Stock.find();
      socket.emit('stocks', stocks.map(stock => stock.symbol));
    } catch (err) {
      console.error('Error fetching stocks:', err);
    }
  });

  socket.on('addStock', async (symbol) => {
    try {
      const existingStock = await Stock.findOne({ symbol });
      if (!existingStock) {
        await Stock.create({ symbol });
        io.emit('updateStocks', await getStocks());
      }
    } catch (err) {
      console.error('Error adding stock:', err);
    }
  });

  socket.on('removeStock', async (symbol) => {
    try {
      await Stock.deleteOne({ symbol });
      io.emit('updateStocks', await getStocks());
    } catch (err) {
      console.error('Error removing stock:', err);
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected');
  });
});

async function getStocks() {
  try {
    const stocks = await Stock.find();
    return stocks.map(stock => stock.symbol);
  } catch (err) {
    console.error('Error fetching stocks:', err);
    return [];
  }
}

server.listen(3000, () => {
  console.log('Server is running on port 3000');
});