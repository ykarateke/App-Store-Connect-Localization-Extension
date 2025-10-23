/**
 * Background Service Worker for App Store Connect Localization Extension
 *
 * Handles:
 * - Extension installation
 * - Basic event logging
 */

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('App Store Connect Localization Extension installed!');
  } else if (details.reason === 'update') {
    console.log('App Store Connect Localization Extension updated!');
  }
});

// Keep service worker alive
chrome.runtime.onMessage.addListener((message, _sender, _sendResponse) => {
  console.log('Background received message:', message);
  return false;
});

console.log('App Store Connect Localization Extension: Background service worker loaded');
