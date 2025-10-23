# App Store Connect Localization Extension

> Automate App Store Connect subscription localizations with a powerful Chrome extension

[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-blue?logo=google-chrome)](https://github.com/ykarateke/App-Store-Connect-Localization-Extension)
[![React](https://img.shields.io/badge/React-18-61dafb?logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A Chrome extension that automates the process of adding subscription localizations in App Store Connect. Save hours of manual data entry with smart automation, real-time progress tracking, and robust error handling.

![Extension Demo](docs/demo.gif) <!-- Add your demo gif here -->

## ✨ Key Features

### 🚀 Core Functionality
- **Automated Form Filling** - Seamlessly integrates with App Store Connect's native forms
- **Bulk Import** - Upload 38+ languages at once via JSON or CSV
- **Smart Language Detection** - Automatically detects and updates existing localizations
- **Drag & Drop Support** - Easy file upload with drag-and-drop interface

### 💪 Advanced Features
- **Real-time Progress Tracking** - Live progress bar with time estimates and completion status
- **Persistent State** - Continue where you left off even if you close the popup
- **Pause/Resume Functionality** - Stop and resume operations at any time
- **Character Limit Validation** - Validates displayName (35 chars) and description (55 chars) before upload
- **Retry Mechanism** - 10 automatic retry attempts with exponential backoff
- **Detailed Result Reporting** - Shows which languages succeeded, failed, or were updated

### 🎨 User Experience
- **Modern UI** - Built with shadcn/ui and Tailwind CSS
- **Turkish Interface** - Native Turkish language support
- **Multi-tab Sync** - Process state syncs across browser tabs
- **One-click Clear** - Quick data cleanup functionality

## 📦 Installation

### From Source

```bash
# Clone the repository
git clone https://github.com/ykarateke/App-Store-Connect-Localization-Extension.git
cd App-Store-Connect-Localization-Extension

# Install dependencies
npm install

# Build for production
npm run build
```

### Load into Chrome

1. Build the extension: `npm run build`
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "**Developer mode**" (top-right toggle)
4. Click "**Load unpacked**"
5. Select the `dist/` folder

🎉 The extension is now installed!

### Development Mode

```bash
# Run with hot reload
npm run dev
```

## 🎯 Usage

### 1. Prepare Your Data

The extension supports both JSON and CSV formats. Sample templates are included in the repository.

**JSON Format:**
```json
{
  "localizations": [
    {
      "language": "en-US",
      "displayName": "Premium Subscription - Weekly",
      "description": "Weekly plan with full access."
    },
    {
      "language": "tr-TR",
      "displayName": "Premium Abonelik - Haftalık",
      "description": "Haftalık plan ile tam erişim."
    }
  ]
}
```

**CSV Format:**
```csv
language,displayName,description
en-US,"Premium - Weekly","Weekly plan with full access."
tr-TR,"Premium - Haftalık","Haftalık plan ile tam erişim."
```

**Character Limits:**
- `displayName`: Maximum 35 characters (including spaces)
- `description`: Maximum 55 characters (including spaces)

Files exceeding these limits will be rejected with detailed error messages.

### 2. Using the Extension

1. Navigate to [App Store Connect](https://appstoreconnect.apple.com/)
2. Go to your app's **Subscriptions** page
   - URL format: `appstoreconnect.apple.com/apps/{APP_ID}/distribution/subscriptions/{SUBSCRIPTION_ID}`
3. Click the extension icon in Chrome
4. Upload your JSON or CSV file (drag-and-drop supported)
5. Select languages using checkboxes
6. Click "**Fill Selected ({N})**"
7. Monitor real-time progress with:
   - Current language being processed
   - Completion percentage (e.g., 5/10 languages)
   - Elapsed time
   - Estimated time remaining
8. View detailed results report showing:
   - ✅ Successfully added languages
   - ⚠️ Failed languages with error details
   - 🕒 Total processing time
   - Status for each language (New/Updated/Error)

### 3. Advanced Features

**Pause and Resume:**
- Click "**Pause**" to stop processing after the current language completes
- Close the popup during processing - progress is saved and will resume when reopened
- Works across browser tabs and Chrome restarts

**Character Validation:**
- Files are validated before upload
- Detailed error display shows which languages and fields exceed limits
- Fix errors and re-upload corrected file

## 🏗️ Architecture

### Tech Stack

- **Frontend**: React 18 + TypeScript
- **Build Tool**: Vite + CRXJS Plugin
- **Styling**: Tailwind CSS + shadcn/ui
- **State Management**: Chrome Storage API + React Hooks
- **Parsing**: PapaParse (CSV)
- **Chrome API**: Manifest v3

### Project Structure

```
/
├── src/
│   ├── popup/                    # React popup UI
│   │   ├── components/
│   │   │   ├── FileUploader.tsx       # File upload component
│   │   │   ├── LanguageList.tsx       # Language selection
│   │   │   ├── ProgressTracker.tsx    # Real-time progress
│   │   │   ├── ResultsDisplay.tsx     # Results summary
│   │   │   └── ValidationErrorDisplay.tsx  # Validation errors
│   │   ├── App.tsx              # Main popup component
│   │   └── main.tsx             # Entry point
│   ├── content/                 # Content script (DOM automation)
│   │   └── index.ts             # Form filling logic
│   ├── background/              # Service worker
│   │   └── index.ts
│   ├── lib/                     # Utilities
│   │   ├── parser.ts            # JSON/CSV parser
│   │   ├── storage.ts           # Chrome storage helpers
│   │   ├── validation.ts        # Character limit validation
│   │   └── utils.ts             # Tailwind utilities
│   ├── types/                   # TypeScript definitions
│   │   └── index.ts
│   ├── components/ui/           # shadcn/ui components
│   │   ├── alert.tsx
│   │   ├── badge.tsx
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── checkbox.tsx
│   │   ├── label.tsx
│   │   └── progress.tsx
│   └── manifest.json            # Chrome extension manifest
├── public/                      # Static assets
│   ├── icon-16.png
│   ├── icon-48.png
│   └── icon-128.png
├── template.json                # Sample JSON template
├── template.csv                 # Sample CSV template
└── README.md
```

## ⚙️ Configuration

### Performance Tuning

The extension uses optimized timing values for fast operation (50% faster than default). Adjust these in `src/content/index.ts` if needed:

```typescript
const TIMING = {
  MODAL_OPEN_WAIT: 1000,       // Wait for modal to open
  MODAL_CLOSE_WAIT: 1500,      // Wait for modal to close
  BETWEEN_LANGUAGES: 1000,     // Wait between languages
  AFTER_SAVE: 750,             // Wait after save for render
  INPUT_DELAY: 250,            // Wait after input changes
  RETRY_DELAY: 500,            // Wait between retry attempts
  ELEMENT_WAIT_TIMEOUT: 15000, // Timeout for finding elements
};
```

### Retry Configuration

Default: 10 retry attempts per language. Modify in `fillLanguageWithRetry()` function:

```typescript
async function fillLanguageWithRetry(
  localization: Localization,
  existingLanguages: string[],
  existingLanguagesCount: number,
  maxRetries = 10  // Change this value
): Promise<FillResult>
```

### Language Code Mapping

The extension automatically maps language codes to App Store Connect format:

```typescript
'en-US' → 'en-US'
'zh-CN' → 'zh-Hans'
'zh-TW' → 'zh-Hant'
'pt-BR' → 'pt-BR'
'pt-PT' → 'pt-PT'
'es-ES' → 'es-ES'
'es-MX' → 'es-MX'
// ... and 30+ more
```

See `src/content/index.ts` → `LOCALE_MAP` for the complete list.

## 🐛 Troubleshooting

### "Could not establish connection"
**Most Common Issue**: Content script not loaded

**Solution**:
1. Reload the App Store Connect page (F5 / Cmd+R)
2. Close and reopen the popup
3. If problem persists: Reload the extension from `chrome://extensions/`

**Verification**: Check browser console for: `🚀 App Store Connect Localization Extension: Content script loaded`

### Validation Errors
- Check character limits (displayName: 35, description: 55)
- Use provided template files as reference
- Review detailed error message showing which fields exceed limits

### Form Filling Not Working
1. **Verify URL**: Must match pattern `appstoreconnect.apple.com/apps/.../subscriptions/...`
2. **Check Console**: Open DevTools → Console for detailed logs
3. **Test Modal**: Click "Add Localization" manually to verify modal appears
4. **Update Selectors**: If App Store Connect UI changed, update selectors in `src/content/index.ts`

### Slow Performance
**Expected Duration** (with optimized settings):
- 10 languages: ~37 seconds
- 20 languages: ~75 seconds
- 38 languages: ~142 seconds

To speed up further (risky - may cause failures):
- Reduce `TIMING` values in `src/content/index.ts`
- Test thoroughly after changes

### DOM Selector Updates

If App Store Connect updates its UI, update selectors in `src/content/index.ts`:

```typescript
const SELECTORS = {
  addLocationButton: 'button[class*="samelogic-selected"]',
  existingLocalizations: 'div.Box-sc-18eybku-0.kIWKuN button',
  modal: {
    container: 'div[class*="Modal__ModalLayout"]',
    localeSelect: '#locale',
    displayNameInput: '#displayName',
    descriptionInput: '#description',
    saveButton: 'button[class*="sc-fhzFiK"][class*="bDWfJY"]',
  },
};
```

## 🚀 Performance

### Speed Improvements
- **50% faster** than initial version
- **10 retry attempts** for reliability
- **Smart caching** with chrome.storage.local
- **Parallel operations** where possible

### Benchmarks
| Languages | Time (v1.0) | Time (Current) | Improvement |
|-----------|-------------|----------------|-------------|
| 10        | ~75s        | **~37s**      | 51% faster  |
| 20        | ~150s       | **~75s**      | 50% faster  |
| 38        | ~285s       | **~142s**     | 50% faster  |

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Use TypeScript for type safety
- Follow existing code style
- Add comments for complex logic
- Test thoroughly on App Store Connect
- Update README for new features

## 📝 Supported Languages

The extension supports 38+ languages including:

🇺🇸 English (US, GB, AU, CA) | 🇹🇷 Turkish | 🇩🇪 German | 🇫🇷 French | 🇪🇸 Spanish | 🇮🇹 Italian | 🇵🇹 Portuguese | 🇷🇺 Russian | 🇨🇳 Chinese | 🇯🇵 Japanese | 🇰🇷 Korean | 🇦🇪 Arabic | 🇮🇳 Hindi | 🇳🇱 Dutch | 🇸🇪 Swedish | 🇳🇴 Norwegian | 🇩🇰 Danish | 🇫🇮 Finnish | 🇵🇱 Polish | 🇨🇿 Czech | 🇸🇰 Slovak | 🇭🇺 Hungarian | 🇷🇴 Romanian | 🇭🇷 Croatian | 🇬🇷 Greek | 🇮🇱 Hebrew | 🇹🇭 Thai | 🇻🇳 Vietnamese | 🇮🇩 Indonesian | 🇲🇾 Malay | 🇺🇦 Ukrainian

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## ⚠️ Disclaimer

This extension is **not** an official App Store Connect tool and is **not** affiliated with or endorsed by Apple Inc. It is developed independently to improve developer productivity. Use at your own discretion.

## 🙏 Acknowledgments

- Built with [shadcn/ui](https://ui.shadcn.com/)
- Styled with [Tailwind CSS](https://tailwindcss.com/)
- Powered by [React](https://reactjs.org/) and [TypeScript](https://www.typescriptlang.org/)

## 📮 Support

For questions, bug reports, or feature requests:
- Open an [issue](https://github.com/ykarateke/App-Store-Connect-Localization-Extension/issues)
- Check existing issues before creating new ones
- Provide detailed information and reproduction steps

---

**Repository**: [https://github.com/ykarateke/App-Store-Connect-Localization-Extension](https://github.com/ykarateke/App-Store-Connect-Localization-Extension)

Made with ❤️ by developers, for developers
