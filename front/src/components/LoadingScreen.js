import React from 'react';
import ReactDOM from 'react-dom';
import '../styles/LoadingScreen.css';

const LoadingScreen = () => {
  const backgroundStyle = {
    backgroundImage:
      "linear-gradient(180deg, rgba(15, 23, 42, 0.72), rgba(15, 23, 42, 0.52)), url('/images/loadingbg.jpg')",
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
  };

  return ReactDOM.createPortal(
    <div className="loading-screen" style={backgroundStyle}>
      <div className="loading-container">
        <div className="spinner"></div>
        <p className="loading-text">Loading...</p>
      </div>
    </div>
    , document.body
  );
};

export default LoadingScreen;

