import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
/* `App` is deliberately not imported here: routes/index.js mounts it as the root
   layout element, so importing it again left an unused binding that failed the
   production build (CRA turns warnings into errors when CI=true, as Vercel does). */
import { RouterProvider } from 'react-router-dom';
import router from './routes';
import { Provider } from 'react-redux'
import { store } from './store/store';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <Provider store = {store}>
    <RouterProvider router= {router} />
    </Provider>
  </React.StrictMode>
);
