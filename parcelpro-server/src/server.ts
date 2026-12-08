

import express from 'express'
import app from './app';
import connectDB from './config/db';
import env from './config/env';

const port = 8000


app.get('/', (req, res) => {
  res.send('Hello World!')
})




const startServer = async (): Promise<void> => {
  try {
    await connectDB();
    app.listen(env.PORT, () => {
      console.log(`Server running on port ${env.PORT}`);
    });
  } catch (error) {
    console.error('Application startup failed:', error);
    process.exit(1);
  }
};
startServer();