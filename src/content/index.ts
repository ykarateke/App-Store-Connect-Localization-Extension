import type { MessagePayload, MessageResponse, Localization, FillResult, ProgressUpdate } from '@/types';
import { getProcessState, saveProcessState, clearProcessState } from '@/lib/storage';
import { initializeContentI18n, t } from '@/i18n/content';

/**
 * App Store Connect DOM manipulation for subscription localizations
 *
 * Bu content script gerçek App Store Connect selector'larını kullanarak
 * abonelik lokalizasyonlarını otomatik olarak ekler/günceller.
 */

// Initialize i18n for content script
initializeContentI18n().then(() => {
  console.log(t('console:loaded'));
}).catch((error) => {
  console.error('Failed to initialize i18n:', error);
});

// Global debug helpers (accessible from browser console)
(window as any).__debugExtension = {
  printAllButtons: () => {
    const buttons = Array.from(document.querySelectorAll('button'));
    console.log('🔍 Debug: All buttons on page:', buttons.length);
    buttons.forEach((btn, index) => {
      console.log(`  [${index}]`, {
        text: btn.textContent?.trim(),
        classes: btn.className,
        id: btn.id,
        ariaLabel: btn.getAttribute('aria-label'),
        dataTestId: btn.getAttribute('data-testid'),
        visible: btn.offsetParent !== null,
      });
    });
    return buttons.length;
  },
  printModalButtons: () => {
    console.log('🧪 Modal içindeki butonlar yazdırılıyor...');
    // This will be implemented after SELECTORS is defined
    const modal = document.querySelector('div[class*="Modal__ModalLayout"]');
    if (!modal) {
      console.log('❌ Modal bulunamadı');
      return 0;
    }
    const buttons = Array.from(modal.querySelectorAll('button'));
    console.log('🔍 Modal içindeki butonlar:', buttons.length);
    buttons.forEach((btn, idx) => {
      console.log(`  [${idx}]`, {
        text: btn.textContent?.trim(),
        classes: btn.className,
        id: btn.id,
        type: (btn as HTMLButtonElement).type,
        disabled: (btn as HTMLButtonElement).disabled,
        visible: btn.offsetParent !== null,
      });
    });
    return buttons.length;
  },
  findAddButton: () => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const addButtons = buttons.filter(btn => {
      const text = btn.textContent?.trim().toLowerCase() || '';
      return text.includes('add') || text.includes('ekle');
    });
    console.log('🔍 "Add" içeren butonlar:', addButtons);
    return addButtons;
  },
  testFindAddLocationButton: () => {
    console.log('🧪 findAddLocationButton() test ediliyor...');
    return 'Function will be called when available';
  }
};

console.log('💡 Debug yardımcıları yüklendi. Konsola şunu yazabilirsiniz:');
console.log('   window.__debugExtension.printAllButtons()    - Tüm butonları listele');
console.log('   window.__debugExtension.printModalButtons()  - Modal içindeki butonları listele');
console.log('   window.__debugExtension.findAddButton()      - "Add" içeren butonları bul');

// ============================================================================
// CONSTANTS
// ============================================================================

const TIMING = {
  MODAL_OPEN_WAIT: 1000,      // Modal açılması için bekleme (50% azaltıldı: 2000 -> 1000)
  MODAL_CLOSE_WAIT: 1500,     // Modal kapanması için bekleme (50% azaltıldı: 3000 -> 1500)
  BETWEEN_LANGUAGES: 1000,    // Diller arası bekleme (50% azaltıldı: 2000 -> 1000)
  AFTER_SAVE: 750,            // Save'den sonra sayfa render için bekleme (50% azaltıldı: 1500 -> 750)
  INPUT_DELAY: 250,           // Her input sonrası bekleme (50% azaltıldı: 500 -> 250)
  RETRY_DELAY: 500,           // Retry denemesi arası bekleme (50% azaltıldı: 1000 -> 500)
  ELEMENT_WAIT_TIMEOUT: 15000, // Element bekleme timeout (değişmedi - timeout olduğu için)
};

const SELECTORS = {
  // Add Location butonu (hiç lokalizasyon yoksa)
  addLocationButton: 'button[class*="samelogic-selected"]',

  // Mevcut lokalizasyonlar listesi
  existingLocalizations: 'div.Box-sc-18eybku-0.kIWKuN button',

  // Modal içindeki alanlar
  modal: {
    container: 'div[class*="Modal__ModalLayout"]',
    localeSelect: '#locale',
    displayNameInput: '#displayName',
    descriptionInput: '#description',
    saveButton: 'button[class*="sc-fhzFiK"][class*="bDWfJY"]',
  },
};

// Dil kodu mapping: extension format -> App Store Connect format
// App Store Connect'teki gerçek option value'ları ile eşleştirilmiştir
const LOCALE_MAP: Record<string, string> = {
  'ar': 'ar-SA',      // Arabic → ar-SA
  'ca': 'ca',         // Catalan
  'zh-CN': 'zh-Hans', // Chinese (Simplified)
  'zh-TW': 'zh-Hant', // Chinese (Traditional)
  'hr': 'hr',         // Croatian
  'cs': 'cs',         // Czech
  'da': 'da',         // Danish
  'nl': 'nl-NL',      // Dutch → nl-NL
  'en-AU': 'en-AU',   // English (Australia)
  'en-CA': 'en-CA',   // English (Canada)
  'en-GB': 'en-GB',   // English (UK)
  'en-US': 'en-US',   // English (US)
  'fi': 'fi',         // Finnish
  'fr': 'fr-FR',      // French → fr-FR
  'fr-CA': 'fr-CA',   // French (Canada)
  'de': 'de-DE',      // German → de-DE
  'el': 'el',         // Greek
  'he': 'he',         // Hebrew
  'hi': 'hi',         // Hindi
  'hu': 'hu',         // Hungarian
  'id': 'id',         // Indonesian
  'it': 'it',         // Italian
  'ja': 'ja',         // Japanese
  'ko': 'ko',         // Korean
  'ms': 'ms',         // Malay
  'no': 'no',         // Norwegian
  'pl': 'pl',         // Polish
  'pt-BR': 'pt-BR',   // Portuguese (Brazil)
  'pt-PT': 'pt-PT',   // Portuguese (Portugal)
  'ro': 'ro',         // Romanian
  'ru': 'ru',         // Russian
  'sk': 'sk',         // Slovak
  'es-MX': 'es-MX',   // Spanish (Mexico)
  'es-ES': 'es-ES',   // Spanish (Spain)
  'sv-SE': 'sv',      // Swedish → sv
  'th-TH': 'th',      // Thai → th
  'tr-TR': 'tr',      // Turkish → tr
  'uk-UA': 'uk',      // Ukrainian → uk
  'vi-VN': 'vi',      // Vietnamese → vi
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Sleep for specified milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Debug helper: Print all buttons with their details
 */
function debugPrintButtons(): void {
  const buttons = Array.from(document.querySelectorAll('button'));
  console.log('🔍 Debug: All buttons on page:', buttons.length);
  buttons.forEach((btn, index) => {
    console.log(`  [${index}]`, {
      text: btn.textContent?.trim(),
      classes: btn.className,
      id: btn.id,
      ariaLabel: btn.getAttribute('aria-label'),
      dataTestId: btn.getAttribute('data-testid'),
      visible: btn.offsetParent !== null,
    });
  });
}

/**
 * Debug helper: Print all buttons inside modal
 */
function debugPrintModalButtons(): void {
  const modal = document.querySelector(SELECTORS.modal.container);
  if (!modal) {
    console.log('❌ Modal container bulunamadı');
    return;
  }

  const buttons = Array.from(modal.querySelectorAll('button'));
  console.log('🔍 Modal içindeki butonlar:', buttons.length);
  buttons.forEach((btn, idx) => {
    console.log(`  [${idx}]`, {
      text: btn.textContent?.trim(),
      classes: btn.className,
      id: btn.id,
      type: (btn as HTMLButtonElement).type,
      disabled: (btn as HTMLButtonElement).disabled,
      ariaLabel: btn.getAttribute('aria-label'),
      visible: btn.offsetParent !== null,
    });
  });
}

/**
 * Wait for button to become enabled
 */
async function waitForButtonEnabled(
  button: HTMLButtonElement,
  timeout = 5000
): Promise<void> {
  const startTime = Date.now();

  while (button.disabled && Date.now() - startTime < timeout) {
    await sleep(100);
  }

  if (button.disabled) {
    throw new Error('Button hala disabled - timeout');
  }
}

/**
 * Click a button properly with proper mouse events to trigger React handlers
 */
async function clickButtonProperly(button: HTMLButtonElement): Promise<void> {
  console.log('🖱️ Butona tıklanıyor...', {
    text: button.textContent?.trim(),
    disabled: button.disabled,
    visible: button.offsetParent !== null,
    classes: button.className,
  });

  // 1. Scroll into view
  button.scrollIntoView({ behavior: 'smooth', block: 'center' });
  await sleep(300);

  // 2. Focus
  button.focus();
  await sleep(100);

  // 3. Wait if disabled
  if (button.disabled) {
    console.log('⏳ Buton disabled, enable olması bekleniyor...');
    await waitForButtonEnabled(button);
  }

  // 4. Dispatch proper mouse events (for React)
  button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
  await sleep(50);
  button.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
  await sleep(50);
  button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

  // 5. Also try native click as fallback
  button.click();

  console.log('✅ Tıklama event\'leri dispatch edildi');
}

/**
 * Find "Add Location" / "Add Localization" button using multiple strategies
 *
 * Bu fonksiyon 5 farklı strateji ile butonu bulmaya çalışır:
 * 1. Metin içeriği (çoklu dil desteği)
 * 2. Aria-label kontrolü
 * 3. Class kombinasyonu
 * 4. DOM konumu (main > ... yapısı)
 * 5. data-testid veya özel attributelar
 */
function findAddLocationButton(): HTMLButtonElement | null {
  console.log('🔍 Add Location butonu aranıyor...');

  const buttons = Array.from(document.querySelectorAll('button'));
  console.log(`  📊 Toplam ${buttons.length} buton bulundu`);

  // Strategy 1: Text content (multiple languages)
  console.log('  1️⃣ Strateji: Metin içeriği kontrolü');
  const textPatterns = [
    'add localization',
    'add location',
    'yerelleştirme ekle',
    'lokalizasyon ekle',
    'add locale',
    'hinzufügen',  // German
    'ajouter',     // French
  ];

  for (const pattern of textPatterns) {
    const button = buttons.find(btn => {
      const text = btn.textContent?.trim().toLowerCase() || '';
      return text === pattern || text.includes(pattern);
    });

    if (button && button.offsetParent !== null) {  // Check if visible
      console.log(`  ✅ Buton bulundu (metin: "${button.textContent?.trim()}")`);
      return button as HTMLButtonElement;
    }
  }

  // Strategy 2: Aria-label
  console.log('  2️⃣ Strateji: Aria-label kontrolü');
  for (const pattern of textPatterns) {
    const button = buttons.find(btn => {
      const ariaLabel = btn.getAttribute('aria-label')?.toLowerCase() || '';
      return ariaLabel.includes(pattern);
    });

    if (button && button.offsetParent !== null) {
      console.log(`  ✅ Buton bulundu (aria-label: "${button.getAttribute('aria-label')}")`);
      return button as HTMLButtonElement;
    }
  }

  // Strategy 3: Class combination (samelogic-selected)
  console.log('  3️⃣ Strateji: Class kombinasyonu');
  const classCandidates = buttons.filter(btn =>
    btn.className.includes('samelogic-selected')
  );

  console.log(`    📌 'samelogic-selected' class'ı olan butonlar: ${classCandidates.length}`);

  for (const btn of classCandidates) {
    const text = btn.textContent?.trim().toLowerCase() || '';
    // Verify it's actually an "add" button
    if (text.includes('add') || text.includes('ekle') || text.includes('ajouter')) {
      if (btn.offsetParent !== null) {
        console.log(`  ✅ Buton bulundu (class: samelogic-selected, text: "${btn.textContent?.trim()}")`);
        return btn as HTMLButtonElement;
      }
    }
  }

  // Strategy 4: DOM location (inside main element, specific structure)
  console.log('  4️⃣ Strateji: DOM konumu (#appstore > main içinde)');
  const mainElement = document.querySelector('#appstore > main');

  if (mainElement) {
    const buttonsInMain = Array.from(mainElement.querySelectorAll('button'));
    console.log(`    📌 main element içinde ${buttonsInMain.length} buton bulundu`);

    for (const pattern of textPatterns) {
      const button = buttonsInMain.find(btn => {
        const text = btn.textContent?.trim().toLowerCase() || '';
        return text.includes(pattern) && btn.offsetParent !== null;
      });

      if (button) {
        console.log(`  ✅ Buton bulundu (main içinde, text: "${button.textContent?.trim()}")`);
        return button as HTMLButtonElement;
      }
    }
  }

  // Strategy 5: data-testid or other data attributes
  console.log('  5️⃣ Strateji: data-* attribute kontrolü');
  const dataTestPatterns = [
    'add-localization',
    'add-location',
    'add-locale',
    'localization-add',
  ];

  for (const pattern of dataTestPatterns) {
    const button = buttons.find(btn => {
      const testId = btn.getAttribute('data-testid')?.toLowerCase() || '';
      const dataAction = btn.getAttribute('data-action')?.toLowerCase() || '';
      return testId.includes(pattern) || dataAction.includes(pattern);
    });

    if (button && button.offsetParent !== null) {
      console.log(`  ✅ Buton bulundu (data-testid/action: "${button.getAttribute('data-testid') || button.getAttribute('data-action')}")`);
      return button as HTMLButtonElement;
    }
  }

  // Not found - log debug info
  console.error('  ❌ Add Location butonu bulunamadı!');
  console.log('  💡 Debug için tüm butonları yazdırıyorum:');
  debugPrintButtons();

  return null;
}

/**
 * Find "Add More" button (SVG + icon) - used after first language is added
 *
 * Bu fonksiyon ilk dil eklendikten SONRA kullanılır.
 * "Localization" section'ındaki (hpwWUG.samelogic-selected) "+" icon butonunu bulur.
 *
 * Stratejiler:
 * 1. Localization section (hpwWUG.samelogic-selected) içindeki SVG buton
 * 2. kIWKuN container içindeki SVG buton
 * 3. Link-sc class ile SVG kombinasyonu
 * 4. Genel SVG buton araması (fallback)
 */
function findAddMoreButton(): HTMLButtonElement | null {
  console.log('🔍 Add More (+) butonu aranıyor (Localization section\'ında)...');

  // Strategy 1: Localization section içindeki + butonu (PRIMARY)
  console.log('  1️⃣ Strateji: Localization section (hpwWUG.samelogic-selected) içinde');

  // Try multiple selectors for the localization section
  const localizationSelectors = [
    'div.hpwWUG.samelogic-selected',      // Exact match from CSS
    'div.hpwWUG',                         // Just hpwWUG class
    'div.samelogic-selected',             // Just samelogic-selected
    'div.Box-sc-18eybku-0.hpwWUG',        // With Box prefix
  ];

  for (const selector of localizationSelectors) {
    const localizationSection = document.querySelector(selector);

    if (localizationSection) {
      console.log(`    ✓ Localization section bulundu: ${selector}`);

      // Find all buttons with SVG inside this section
      const sectionButtons = Array.from(localizationSection.querySelectorAll('button')) as HTMLButtonElement[];
      console.log(`    📌 Section içinde ${sectionButtons.length} buton bulundu`);

      // Look for SVG buttons
      for (const btn of sectionButtons) {
        const svg = btn.querySelector('svg');
        if (svg && btn.offsetParent !== null) {
          const rect = btn.getBoundingClientRect();
          console.log(`    🔍 SVG buton bulundu: ${rect.width}x${rect.height}px, text="${btn.textContent?.trim()}"`);

          // Prefer small icon buttons (< 60px)
          if (rect.width < 60 && rect.height < 60) {
            console.log(`  ✅ Buton bulundu (Localization section içinde küçük SVG buton)`);
            return btn;
          }
        }
      }

      // If no small button found, try any SVG button in this section
      const anySvgButton = sectionButtons.find(btn =>
        btn.querySelector('svg') && btn.offsetParent !== null
      );

      if (anySvgButton) {
        console.log(`  ✅ Buton bulundu (Localization section içinde SVG buton - any size)`);
        return anySvgButton;
      }
    } else {
      console.log(`    ❌ Section bulunamadı: ${selector}`);
    }
  }

  // Strategy 2: kIWKuN container içindeki buton (language list container)
  console.log('  2️⃣ Strateji: kIWKuN container içinde (language list)');

  // Try multiple selectors for kIWKuN container
  const kIWKuNSelectors = [
    'div.Box-sc-18eybku-0.kIWKuN',
    'div.kIWKuN',
  ];

  for (const selector of kIWKuNSelectors) {
    const kIWKuNContainer = document.querySelector(selector);

    if (kIWKuNContainer) {
      console.log(`    ✓ kIWKuN container bulundu: ${selector}`);
      const containerButtons = Array.from(kIWKuNContainer.querySelectorAll('button')) as HTMLButtonElement[];
      console.log(`    📌 Container içinde ${containerButtons.length} buton`);

      // Look for SVG button with specific classes
      for (const btn of containerButtons) {
        const hasSvg = btn.querySelector('svg') !== null;
        const isVisible = btn.offsetParent !== null;
        const hasLinkClass = btn.className.includes('Link-sc') ||
                             btn.className.includes('dipoLg') ||
                             btn.className.includes('cJMoTV');

        if (hasSvg && isVisible) {
          const rect = btn.getBoundingClientRect();
          console.log(`    🔍 Buton bulundu: hasLinkClass=${hasLinkClass}, size=${Math.round(rect.width)}x${Math.round(rect.height)}`);

          if (rect.width < 80 && rect.height < 80) {
            console.log(`  ✅ Buton bulundu (kIWKuN container içinde SVG icon)`);
            return btn;
          }
        }
      }
    } else {
      console.log(`    ❌ Container bulunamadı: ${selector}`);
    }
  }

  // Strategy 3: dpUYCw wrapper içindeki buton (button wrapper)
  console.log('  3️⃣ Strateji: dpUYCw wrapper içinde');
  const dpUYCwWrapper = document.querySelector('div.dpUYCw');

  if (dpUYCwWrapper) {
    console.log(`    ✓ dpUYCw wrapper bulundu`);
    const wrapperButtons = Array.from(dpUYCwWrapper.querySelectorAll('button')) as HTMLButtonElement[];
    console.log(`    📌 Wrapper içinde ${wrapperButtons.length} buton`);

    for (const btn of wrapperButtons) {
      if (btn.querySelector('svg') && btn.offsetParent !== null) {
        console.log(`  ✅ Buton bulundu (dpUYCw wrapper içinde SVG buton)`);
        return btn;
      }
    }
  } else {
    console.log(`    ❌ dpUYCw wrapper bulunamadı`);
  }

  // Strategy 4: Link-sc class with SVG (specific to App Store Connect)
  console.log('  4️⃣ Strateji: Link-sc class ile SVG kombinasyonu');
  const allButtons = Array.from(document.querySelectorAll('button'));
  const linkButtons = allButtons.filter(btn =>
    btn.className.includes('Link-sc') &&
    btn.querySelector('svg') &&
    btn.offsetParent !== null
  );

  console.log(`    📌 Link-sc + SVG butonlar: ${linkButtons.length}`);

  if (linkButtons.length > 0) {
    // Prefer smaller buttons (icon buttons)
    for (const btn of linkButtons) {
      const rect = btn.getBoundingClientRect();
      if (rect.width < 60 && rect.height < 60) {
        console.log(`  ✅ Buton bulundu (Link-sc + SVG + small: ${rect.width}x${rect.height}px)`);
        return btn as HTMLButtonElement;
      }
    }
  }

  // Strategy 5: General SVG button search (fallback)
  console.log('  5️⃣ Strateji: Genel SVG buton araması (fallback)');
  const svgButtons = allButtons.filter(btn => {
    const svg = btn.querySelector('svg');
    return svg !== null && btn.offsetParent !== null;
  });

  console.log(`    📌 Toplam SVG butonlar: ${svgButtons.length}`);

  // Look for smallest SVG button (most likely to be + icon)
  let smallestButton: HTMLButtonElement | null = null;
  let smallestSize = 1000;

  for (const btn of svgButtons) {
    const rect = btn.getBoundingClientRect();
    const size = rect.width * rect.height;

    if (rect.width < 60 && rect.height < 60 && size < smallestSize) {
      smallestButton = btn as HTMLButtonElement;
      smallestSize = size;
    }
  }

  if (smallestButton) {
    const rect = smallestButton.getBoundingClientRect();
    console.log(`  ✅ Buton bulundu (en küçük SVG buton: ${rect.width}x${rect.height}px)`);
    return smallestButton;
  }

  // Not found - detailed debug
  console.error('  ❌ Add More (+) butonu bulunamadı!');
  console.log('  💡 Debug bilgisi:');
  console.log('    1. Localization section var mı?');
  localizationSelectors.forEach(sel => {
    const el = document.querySelector(sel);
    console.log(`       ${sel}: ${el ? '✓ Var' : '✗ Yok'}`);
  });

  console.log('    2. İlk 10 SVG buton:');
  svgButtons.slice(0, 10).forEach((btn, idx) => {
    const rect = btn.getBoundingClientRect();
    console.log(`       [${idx}]`, {
      text: btn.textContent?.trim(),
      classes: btn.className,
      size: `${Math.round(rect.width)}x${Math.round(rect.height)}`,
      visible: btn.offsetParent !== null,
    });
  });

  return null;
}

/**
 * Find Save button in modal using multiple strategies
 *
 * Bu fonksiyon 6 farklı strateji ile Save butonunu bulmaya çalışır:
 * 1. Metin içeriği (add, save, done, kaydet - çoklu dil)
 * 2. Class kombinasyonu (sc-fhzFiK, bDWfJY, samelogic-selected)
 * 3. Button position (modal'ın sağ altındaki buton)
 * 4. Button type="submit"
 * 5. Primary button styling
 * 6. Aria-label kontrolü
 */
function findSaveButton(): HTMLButtonElement | null {
  console.log('🔍 Save butonu aranıyor...');

  // First, find the modal container
  const modal = document.querySelector(SELECTORS.modal.container);
  if (!modal) {
    console.error('  ❌ Modal container bulunamadı!');
    return null;
  }

  const buttons = Array.from(modal.querySelectorAll('button')) as HTMLButtonElement[];
  console.log(`  📊 Modal içinde ${buttons.length} buton bulundu`);

  // Only consider visible and enabled buttons
  const visibleButtons = buttons.filter(btn => btn.offsetParent !== null);
  console.log(`  👁️ Görünür buton sayısı: ${visibleButtons.length}`);

  // Strategy 1: Text content (primary action words)
  console.log('  1️⃣ Strateji: Metin içeriği kontrolü');
  const textPatterns = [
    'add',           // English - "Add"
    'save',          // English - "Save"
    'done',          // English - "Done"
    'kaydet',        // Turkish
    'tamam',         // Turkish
    'ekle',          // Turkish
    'hinzufügen',    // German
    'speichern',     // German
    'enregistrer',   // French
    'guardar',       // Spanish
  ];

  for (const pattern of textPatterns) {
    const button = visibleButtons.find(btn => {
      const text = btn.textContent?.trim().toLowerCase() || '';
      return text === pattern || text.includes(pattern);
    });

    if (button) {
      console.log(`  ✅ Buton bulundu (metin: "${button.textContent?.trim()}")`);
      return button;
    }
  }

  // Strategy 2: Class combination (sc-fhzFiK + bDWfJY + samelogic-selected)
  console.log('  2️⃣ Strateji: Class kombinasyonu');
  const classButton = visibleButtons.find(btn =>
    btn.className.includes('sc-fhzFiK') &&
    btn.className.includes('bDWfJY') &&
    btn.className.includes('samelogic-selected')
  );

  if (classButton) {
    console.log(`  ✅ Buton bulundu (class kombinasyonu: "${classButton.textContent?.trim()}")`);
    return classButton;
  }

  // Strategy 3: Button position (rightmost button in modal footer)
  console.log('  3️⃣ Strateji: Button pozisyonu (modal footer\'da sağdaki)');
  // Look for buttons in the modal footer area
  const footerButtons = visibleButtons.filter(btn => {
    const rect = btn.getBoundingClientRect();
    const modalRect = modal.getBoundingClientRect();
    // Check if button is in the bottom portion of modal
    return rect.bottom > modalRect.bottom - 100;
  });

  if (footerButtons.length > 0) {
    // Get the rightmost button
    const rightmostButton = footerButtons.reduce((prev, curr) => {
      const prevRect = prev.getBoundingClientRect();
      const currRect = curr.getBoundingClientRect();
      return currRect.right > prevRect.right ? curr : prev;
    });

    console.log(`  ✅ Buton bulundu (en sağdaki buton: "${rightmostButton.textContent?.trim()}")`);
    return rightmostButton;
  }

  // Strategy 4: Button type="submit"
  console.log('  4️⃣ Strateji: type="submit" kontrolü');
  const submitButton = visibleButtons.find(btn => btn.type === 'submit');

  if (submitButton) {
    console.log(`  ✅ Buton bulundu (type=submit: "${submitButton.textContent?.trim()}")`);
    return submitButton;
  }

  // Strategy 5: Primary button styling (look for primary/accent classes)
  console.log('  5️⃣ Strateji: Primary button styling');
  const primaryButton = visibleButtons.find(btn => {
    const classes = btn.className.toLowerCase();
    return classes.includes('primary') ||
           classes.includes('accent') ||
           classes.includes('action');
  });

  if (primaryButton) {
    console.log(`  ✅ Buton bulundu (primary styling: "${primaryButton.textContent?.trim()}")`);
    return primaryButton;
  }

  // Strategy 6: Aria-label
  console.log('  6️⃣ Strateji: Aria-label kontrolü');
  for (const pattern of textPatterns) {
    const button = visibleButtons.find(btn => {
      const ariaLabel = btn.getAttribute('aria-label')?.toLowerCase() || '';
      return ariaLabel.includes(pattern);
    });

    if (button) {
      console.log(`  ✅ Buton bulundu (aria-label: "${button.getAttribute('aria-label')}")`);
      return button;
    }
  }

  // Not found - log debug info
  console.error('  ❌ Save butonu bulunamadı!');
  console.log('  💡 Modal içindeki butonları yazdırıyorum:');
  debugPrintModalButtons();

  return null;
}

/**
 * Wait for an element to appear in the DOM
 */
function waitForElement(selector: string, timeout = TIMING.ELEMENT_WAIT_TIMEOUT): Promise<Element> {
  return new Promise((resolve, reject) => {
    const element = document.querySelector(selector);
    if (element) {
      return resolve(element);
    }

    const observer = new MutationObserver(() => {
      const element = document.querySelector(selector);
      if (element) {
        observer.disconnect();
        resolve(element);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    setTimeout(() => {
      observer.disconnect();
      reject(new Error(`Element bulunamadı: ${selector}`));
    }, timeout);
  });
}

/**
 * Wait for an element to disappear from the DOM
 */
function waitForElementToDisappear(selector: string, timeout = TIMING.ELEMENT_WAIT_TIMEOUT): Promise<void> {
  return new Promise((resolve, reject) => {
    const element = document.querySelector(selector);
    if (!element) {
      return resolve();
    }

    const observer = new MutationObserver(() => {
      const element = document.querySelector(selector);
      if (!element) {
        observer.disconnect();
        resolve();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    setTimeout(() => {
      observer.disconnect();
      reject(new Error(`Element hala mevcut: ${selector}`));
    }, timeout);
  });
}

/**
 * Trigger React change events on an input element
 */
function triggerReactChange(element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string): void {
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    element.constructor.prototype,
    'value'
  )?.set;

  if (nativeInputValueSetter) {
    nativeInputValueSetter.call(element, value);
  } else {
    element.value = value;
  }

  // Trigger events for React
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
  element.dispatchEvent(new Event('blur', { bubbles: true }));
}

/**
 * Click an element and wait
 */
async function clickAndWait(element: HTMLElement, waitTime = TIMING.INPUT_DELAY): Promise<void> {
  element.click();
  await sleep(waitTime);
}

// ============================================================================
// MAIN FUNCTIONS
// ============================================================================

/**
 * Get existing localizations from the page
 *
 * Bu fonksiyon mevcut lokalizasyonları tespit eder.
 * Birden fazla selector ve yöntem kullanır.
 *
 * IMPORTANT: Only detects ACTUAL added language entries, not partial text matches
 */
function getExistingLocalizations(): string[] {
  console.log('🔍 Mevcut lokalizasyonlar tespit ediliyor...');

  const languages: string[] = [];

  // Strategy 1: Look for edit/delete buttons in the localization list
  // These buttons only appear when actual languages have been added
  const existingButtons = document.querySelectorAll(SELECTORS.existingLocalizations);
  console.log(`  📌 Selector 1 (${SELECTORS.existingLocalizations}): ${existingButtons.length} buton`);

  existingButtons.forEach(button => {
    // Try to extract language from button attributes or text content
    const dataLocale = button.getAttribute('data-locale');
    const ariaLabel = button.getAttribute('aria-label');
    const textContent = button.textContent?.trim();

    if (dataLocale) {
      languages.push(dataLocale);
      console.log(`    ✓ Dil bulundu (data-locale): ${dataLocale}`);
    } else if (ariaLabel) {
      // Extract language code from aria-label if present
      const match = ariaLabel.match(/([a-z]{2}(-[A-Z]{2})?)/);
      if (match) {
        languages.push(match[0]);
        console.log(`    ✓ Dil bulundu (aria-label): ${match[0]}`);
      }
    } else if (textContent) {
      // Try to match EXACT language name in button text (not partial matches)
      Object.entries(LOCALE_MAP).forEach(([key, value]) => {
        // EXACT match only - avoid false positives like "ca" in "Localization"
        if (textContent === value || textContent === key) {
          if (!languages.includes(key)) {
            languages.push(key);
            console.log(`    ✓ Dil bulundu (exact text match): ${key}`);
          }
        }
      });
    }
  });

  // Strategy 2: Look for language rows in a list/table structure
  // This looks for actual language entry rows, not just any container
  if (languages.length === 0) {
    console.log('  📌 Selector 2: Dil satırları aranıyor...');

    // Look for rows that contain both a language name AND edit/delete actions
    const possibleRows = document.querySelectorAll('div[class*="Box"], div[role="row"], tr');
    console.log(`    ℹ️ Kontrol edilecek ${possibleRows.length} satır bulundu`);

    let checkedCount = 0;
    possibleRows.forEach(row => {
      // Only check first 50 rows to avoid performance issues
      if (checkedCount >= 50) return;
      checkedCount++;

      const rowText = row.textContent?.trim() || '';
      const hasButton = row.querySelector('button') !== null;

      // A real language row should have:
      // 1. A button (edit/delete)
      // 2. Language name text
      // 3. Reasonable text length (not too long like full page content)
      if (hasButton && rowText.length > 3 && rowText.length < 200) {
        Object.entries(LOCALE_MAP).forEach(([key, value]) => {
          // Look for EXACT language name match (not substring)
          // Use word boundaries to avoid "ca" in "Localization"
          const regex = new RegExp(`\\b${value}\\b`, 'i');
          if (regex.test(rowText) && !languages.includes(key)) {
            // Additional validation: row should not contain common non-language words
            const isNotJustHeader = !rowText.toLowerCase().includes('add localization') &&
                                   !rowText.toLowerCase().includes('display name') &&
                                   !rowText.toLowerCase().includes('description');

            if (isNotJustHeader) {
              languages.push(key);
              console.log(`    ✓ Dil bulundu (language row): ${key} - "${rowText.substring(0, 50)}..."`);
            }
          }
        });
      }
    });
  }

  // Strategy 3: Count language-specific elements (like flag icons or locale badges)
  if (languages.length === 0) {
    console.log('  📌 Selector 3: Dil badge/icon\'ları aranıyor...');

    // Look for elements that look like language badges or labels
    const badges = document.querySelectorAll('[class*="locale"], [class*="language"], [data-locale], [lang]');
    console.log(`    ℹ️ ${badges.length} badge/icon bulundu`);

    badges.forEach(badge => {
      const locale = badge.getAttribute('data-locale') || badge.getAttribute('lang');
      if (locale && locale.length <= 10) { // Valid locale codes are short
        // Check if it's a real locale code format
        if (/^[a-z]{2}(-[A-Z]{2})?$/.test(locale)) {
          if (!languages.includes(locale)) {
            languages.push(locale);
            console.log(`    ✓ Dil bulundu (badge): ${locale}`);
          }
        }
      }
    });
  }

  // IMPORTANT: Even if we can't extract language codes, if we found buttons, that means languages exist
  // So return a dummy entry to indicate "languages exist" (used for button logic)
  if (languages.length === 0 && existingButtons.length > 0) {
    console.log('  ⚠️ Butonlar bulundu ama dil kodu çıkarılamadı - placeholder ekleniyor');
    languages.push('__EXISTS__'); // Placeholder to indicate languages exist
  }

  console.log('📋 Tespit edilen lokalizasyonlar:', languages.length > 0 ? languages : '(boş)');
  console.log(`ℹ️ Buton sayısı: ${existingButtons.length}, Tespit edilen dil sayısı: ${languages.length}`);
  return languages;
}

/**
 * Open localization modal (either add new or edit existing)
 */
async function openLocalizationModal(language: string, isNew: boolean, existingLanguagesCount = 0): Promise<void> {
  console.log(`🔓 Modal açılıyor: ${language} (${isNew ? 'Yeni' : 'Güncelleme'})`);
  console.log(`  ℹ️ Mevcut dil sayısı: ${existingLanguagesCount}`);

  if (isNew) {
    let addButton: HTMLButtonElement | null = null;

    // Strategy: Try "Add Localization" button first (works for first language)
    // For subsequent languages, use "+" icon button
    if (existingLanguagesCount === 0) {
      console.log('  🔍 "Add Localization" butonu aranıyor (ilk dil)...');
      addButton = findAddLocationButton();
    } else {
      console.log('  🔍 "+" icon butonu aranıyor (dil #' + (existingLanguagesCount + 1) + ')...');
      addButton = findAddMoreButton();

      // Fallback: If "+" not found, try "Add Localization" (some edge cases)
      if (!addButton) {
        console.log('  ℹ️ "+" bulunamadı, "Add Localization" deneniyor...');
        addButton = findAddLocationButton();
      }
    }

    if (!addButton) {
      const errorMsg = existingLanguagesCount === 0
        ? 'Add Localization butonu bulunamadı (ilk dil için).'
        : `Ne "Add Localization" ne de "+" butonu bulunamadı (${existingLanguagesCount} dil var).`;

      throw new Error(
        errorMsg + '\\n\\n' +
        'Olası nedenler:\\n' +
        '1. Sayfa henüz tam yüklenmemiş olabilir\\n' +
        '2. Buton farklı bir dilde görüntüleniyor olabilir\\n' +
        '3. App Store Connect arayüzü değişmiş olabilir\\n\\n' +
        'Konsol loglarını kontrol edin, butonların listesi yazdırılmıştır.'
      );
    }

    await clickAndWait(addButton, TIMING.MODAL_OPEN_WAIT);
  } else {
    // Find and click edit button for this language
    const appStoreLanguage = LOCALE_MAP[language] || language;
    const existingButtons = document.querySelectorAll(SELECTORS.existingLocalizations);

    let languageButton: HTMLElement | null = null;

    existingButtons.forEach(button => {
      const dataLocale = button.getAttribute('data-locale');
      const text = button.textContent?.trim();

      if (dataLocale === appStoreLanguage ||
          dataLocale === language ||
          text?.includes(appStoreLanguage) ||
          text?.includes(language)) {
        languageButton = button as HTMLElement;
      }
    });

    if (!languageButton) {
      throw new Error(`${language} dili için düzenleme butonu bulunamadı`);
    }

    await clickAndWait(languageButton, TIMING.MODAL_OPEN_WAIT);
  }

  // Wait for modal to appear
  await waitForElement(SELECTORS.modal.container);
  console.log('✅ Modal açıldı');
}

/**
 * Fill localization form in the modal
 */
async function fillLocalizationForm(localization: Localization): Promise<void> {
  console.log(`📝 Form dolduruluyor: ${localization.language}`);

  // CRITICAL: Verify modal is actually open before trying to fill form
  const modal = document.querySelector(SELECTORS.modal.container);
  if (!modal) {
    throw new Error('❌ Modal açık değil! Form doldurulamıyor. Modal önce açılmalı.');
  }

  const appStoreLanguage = LOCALE_MAP[localization.language] || localization.language;
  console.log(`  ℹ️ Orijinal dil kodu: ${localization.language}`);
  console.log(`  ℹ️ App Store dil kodu: ${appStoreLanguage}`);

  // Wait for all form elements
  await waitForElement(SELECTORS.modal.localeSelect);
  await waitForElement(SELECTORS.modal.displayNameInput);
  await waitForElement(SELECTORS.modal.descriptionInput);

  // Fill locale select
  const localeSelect = document.querySelector(SELECTORS.modal.localeSelect) as HTMLSelectElement;
  if (!localeSelect) {
    throw new Error('Dil seçim alanı bulunamadı');
  }

  // Debug: Show all available options
  const options = Array.from(localeSelect.options);
  console.log(`  🔍 Select içinde ${options.length} option mevcut:`);
  options.forEach((opt, idx) => {
    if (idx < 10) { // Only show first 10 to avoid spam
      console.log(`    [${idx}] value="${opt.value}" text="${opt.textContent}"`);
    }
  });
  if (options.length > 10) {
    console.log(`    ... ve ${options.length - 10} option daha`);
  }

  // Check if our target value exists
  const targetOption = options.find(opt => opt.value === appStoreLanguage);
  if (targetOption) {
    console.log(`  ✅ Hedef option bulundu: value="${targetOption.value}" text="${targetOption.textContent}"`);
  } else {
    console.warn(`  ⚠️ Hedef option BULUNAMADI: "${appStoreLanguage}"`);
    console.log(`  💡 Benzer option'lar aranıyor...`);

    // Try to find similar options
    const similarOptions = options.filter(opt =>
      opt.value.toLowerCase().includes(localization.language.toLowerCase()) ||
      opt.value.toLowerCase().includes(appStoreLanguage.toLowerCase()) ||
      opt.textContent?.toLowerCase().includes(localization.language.toLowerCase())
    );

    if (similarOptions.length > 0) {
      console.log(`  📌 Benzer ${similarOptions.length} option bulundu:`);
      similarOptions.forEach(opt => {
        console.log(`    → value="${opt.value}" text="${opt.textContent}"`);
      });
    }
  }

  // Current value before change
  console.log(`  📌 Şu anki seçili değer (değiştirmeden önce): "${localeSelect.value}"`);

  // Set the value
  triggerReactChange(localeSelect, appStoreLanguage);
  await sleep(TIMING.INPUT_DELAY);

  // Check what actually got selected
  const actualSelectedValue = localeSelect.value;
  const actualSelectedOption = localeSelect.options[localeSelect.selectedIndex];

  console.log(`  📌 Değiştirme sonrası seçili değer: "${actualSelectedValue}"`);
  console.log(`  📌 Seçili option text: "${actualSelectedOption?.textContent}"`);

  if (actualSelectedValue === appStoreLanguage) {
    console.log(`  ✅ Dil DOĞRU seçildi: ${appStoreLanguage}`);
  } else {
    console.error(`  ❌ YANLIŞ dil seçildi!`);
    console.error(`    Beklenen: "${appStoreLanguage}"`);
    console.error(`    Gerçek: "${actualSelectedValue}"`);
    console.error(`  ⚠️ Bu bir hata - form yanlış dille kaydedilecek!`);
  }

  // Fill display name
  const displayNameInput = document.querySelector(SELECTORS.modal.displayNameInput) as HTMLInputElement;
  if (!displayNameInput) {
    throw new Error('Başlık alanı bulunamadı');
  }

  triggerReactChange(displayNameInput, localization.displayName);
  await sleep(TIMING.INPUT_DELAY);
  console.log(`  ✓ Başlık girildi: ${localization.displayName}`);

  // Fill description
  const descriptionInput = document.querySelector(SELECTORS.modal.descriptionInput) as HTMLTextAreaElement;
  if (!descriptionInput) {
    throw new Error('Açıklama alanı bulunamadı');
  }

  triggerReactChange(descriptionInput, localization.description);
  await sleep(TIMING.INPUT_DELAY);
  console.log(`  ✓ Açıklama girildi`);

  console.log('✅ Form dolduruldu');
}

/**
 * Save localization and close modal
 */
async function saveLocalization(): Promise<void> {
  console.log('💾 Kaydediliyor...');

  // Find save button using robust finder
  const saveButton = findSaveButton();

  if (!saveButton) {
    console.error('❌ Save butonu bulunamadı!');
    console.log('💡 Modal içindeki butonları yazdırıyorum:');
    debugPrintModalButtons();
    throw new Error(
      'Kaydet butonu bulunamadı.\\n\\n' +
      'Olası nedenler:\\n' +
      '1. Modal henüz tam yüklenmemiş olabilir\\n' +
      '2. Buton farklı bir dilde görüntüleniyor olabilir\\n' +
      '3. App Store Connect arayüzü değişmiş olabilir\\n\\n' +
      'Console loglarını kontrol edin, tüm modal butonlarının listesi yazdırılmıştır.'
    );
  }

  // Click button properly with mouse events
  await clickButtonProperly(saveButton);
  await sleep(TIMING.MODAL_CLOSE_WAIT);

  // Wait for modal to close
  try {
    await waitForElementToDisappear(SELECTORS.modal.container);
    console.log('✅ Kaydedildi ve modal kapandı');
  } catch (error) {
    console.error('❌ Modal kapanmadı! Form kaydedilmemiş olabilir.');
    console.error('🔍 Olası sorunlar:');
    console.error('  1. Tıklama event\'i React handler\'ını tetiklemedi');
    console.error('  2. Form validation hatası var (required field boş olabilir)');
    console.error('  3. Yanlış buton tıklandı');
    console.error('  4. Network hatası / API request başarısız oldu');
    console.log('💡 Modal içindeki butonları tekrar yazdırıyorum:');
    debugPrintModalButtons();

    throw new Error('Modal kapanmadı - kayıt başarısız olabilir');
  }
}

/**
 * Fill a single language with retry logic
 */
async function fillLanguageWithRetry(
  localization: Localization,
  existingLanguages: string[],
  existingLanguagesCount: number,
  maxRetries = 10
): Promise<FillResult> {
  const isNew = !existingLanguages.includes(localization.language) &&
                !existingLanguages.includes(LOCALE_MAP[localization.language]);

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      console.log(`\n🔄 Deneme ${attempt + 1}/${maxRetries}: ${localization.language}`);

      // Open modal with existing languages count for smart button selection
      await openLocalizationModal(localization.language, isNew, existingLanguagesCount);

      // Fill form
      await fillLocalizationForm(localization);

      // Save
      await saveLocalization();

      // Wait for page to update after save
      console.log(`⏳ ${TIMING.AFTER_SAVE}ms bekleniyor (sayfa render için)...`);
      await sleep(TIMING.AFTER_SAVE);

      // Success!
      return {
        language: localization.language,
        success: true,
        isNew,
        retryCount: attempt,
      };

    } catch (error) {
      console.error(`❌ Hata (Deneme ${attempt + 1}/${maxRetries}):`, error);

      if (attempt < maxRetries - 1) {
        console.log(`⏳ ${TIMING.RETRY_DELAY}ms sonra tekrar deneniyor...`);
        await sleep(TIMING.RETRY_DELAY);
      } else {
        // Final failure
        return {
          language: localization.language,
          success: false,
          isNew,
          error: error instanceof Error ? error.message : 'Bilinmeyen hata',
          retryCount: attempt + 1,
        };
      }
    }
  }

  // Should never reach here, but TypeScript needs it
  return {
    language: localization.language,
    success: false,
    isNew,
    error: 'Maksimum deneme sayısına ulaşıldı',
    retryCount: maxRetries,
  };
}

/**
 * Fill all selected localizations
 */
async function fillAllLocalizations(
  localizations: Localization[],
  selectedLanguages: string[]
): Promise<MessageResponse> {
  const startTime = Date.now();
  const results: FillResult[] = [];

  // Initialize process state in storage
  await saveProcessState({
    isProcessing: true,
    shouldStop: false,
    shouldPause: false,
    isPaused: false,
    progress: null,
    startTime: startTime,
    tabId: null,
  });

  console.log(`\n🚀 Toplam ${selectedLanguages.length} dil doldurulacak`);

  // Get initial existing localizations
  let existingLanguages = getExistingLocalizations();
  let existingLanguagesCount = existingLanguages.length;

  // Filter selected localizations
  const selectedLocs = localizations.filter(loc =>
    selectedLanguages.includes(loc.language)
  );

  // Process each language
  for (let i = 0; i < selectedLocs.length; i++) {
    // Check if stop or pause was requested from storage
    const state = await getProcessState();
    if (state?.shouldStop) {
      console.log(`\n⏹️  İşlem kullanıcı tarafından durduruldu (${i}/${selectedLocs.length} tamamlandı)`);
      break;
    }

    // Handle pause - wait until resumed
    if (state?.shouldPause) {
      console.log(`\n⏸️  İşlem duraklatıldı (${i}/${selectedLocs.length} tamamlandı)`);

      // Update state to show paused
      await saveProcessState({
        ...state,
        isPaused: true,
        shouldPause: false, // Clear the flag since we've acted on it
      });

      // Wait for resume
      while (true) {
        await sleep(1000); // Check every second
        const currentState = await getProcessState();

        if (currentState?.shouldStop) {
          console.log(`\n⏹️  Duraklatılmış işlem durduruldu`);
          break;
        }

        if (!currentState?.isPaused && currentState) {
          console.log(`\n▶️  İşlem devam ettiriliyor...`);
          // Update state to show resumed
          await saveProcessState({
            isProcessing: currentState.isProcessing,
            shouldStop: currentState.shouldStop,
            shouldPause: false,
            isPaused: false,
            progress: currentState.progress,
            startTime: currentState.startTime,
            tabId: currentState.tabId,
          });
          break;
        }
      }

      // Check again if stop was requested during pause
      const finalState = await getProcessState();
      if (finalState?.shouldStop) {
        console.log(`\n⏹️  İşlem durduruldu`);
        break;
      }
    }

    const loc = selectedLocs[i];
    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`📍 ${i + 1}/${selectedLocs.length}: ${loc.language}`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`ℹ️ Mevcut dil sayısı: ${existingLanguagesCount}`);

    // Send progress update to popup
    const elapsedTime = Date.now() - startTime;
    const avgTimePerLanguage = i > 0 ? elapsedTime / i : 7000; // Default 7s per language
    const remainingLanguages = selectedLocs.length - i;
    const estimatedRemaining = Math.round(avgTimePerLanguage * remainingLanguages);

    const progressUpdate: ProgressUpdate = {
      currentLanguage: loc.language,
      completedCount: i,
      totalCount: selectedLocs.length,
      elapsedTime,
      estimatedRemaining,
    };

    // Save progress to storage (persists even if popup closes)
    await saveProcessState({
      isProcessing: true,
      shouldStop: false,
      shouldPause: false,
      isPaused: false,
      progress: progressUpdate,
      startTime: startTime,
      tabId: null,
    });

    // Also send to popup if it's open
    try {
      chrome.runtime.sendMessage({
        type: 'PROGRESS_UPDATE',
        data: progressUpdate,
      });
    } catch (error) {
      console.warn('⚠️ Could not send progress update to popup (popup might be closed):', error);
    }

    const result = await fillLanguageWithRetry(loc, existingLanguages, existingLanguagesCount);
    results.push(result);

    // If successful, refresh existing languages for next iteration
    if (result.success) {
      console.log(`\n🔄 Mevcut diller yeniden tespit ediliyor...`);
      existingLanguages = getExistingLocalizations();
      existingLanguagesCount = existingLanguages.length;
      console.log(`✅ Güncel dil sayısı: ${existingLanguagesCount}`);
    }

    // Wait between languages (except for the last one)
    if (i < selectedLocs.length - 1) {
      console.log(`\n⏸️  ${TIMING.BETWEEN_LANGUAGES}ms bekleniyor...`);
      await sleep(TIMING.BETWEEN_LANGUAGES);
    }
  }

  const totalTime = Date.now() - startTime;
  const successCount = results.filter(r => r.success).length;
  const failureCount = results.filter(r => !r.success).length;

  console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`✅ İşlem tamamlandı!`);
  console.log(`   Başarılı: ${successCount}`);
  console.log(`   Başarısız: ${failureCount}`);
  console.log(`   Toplam Süre: ${(totalTime / 1000).toFixed(1)}s`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

  // Clear process state from storage
  await clearProcessState();
  console.log('🧹 Process state cleared from storage');

  return {
    success: successCount > 0,
    message: successCount === results.length
      ? `${successCount} dil başarıyla dolduruldu!`
      : `${successCount} dil dolduruldu, ${failureCount} dil başarısız oldu.`,
    results,
    totalTime,
  };
}

// ============================================================================
// MESSAGE LISTENER
// ============================================================================

chrome.runtime.onMessage.addListener((
  message: MessagePayload | { type: 'PING' },
  _sender,
  sendResponse: (response: MessageResponse | { status: string }) => void
) => {
  console.log('📨 Message received:', message.type);

  // Ping-pong mekanizması - content script'in hazır olduğunu kontrol et
  if (message.type === 'PING') {
    console.log('✅ Responding to PING - content script is ready!');
    sendResponse({ status: 'ready' });
    return true;
  }

  // Pause filling işlemi
  if (message.type === 'PAUSE_FILLING') {
    console.log('⏸️  PAUSE signal received - updating storage flag');
    (async () => {
      const state = await getProcessState();
      if (state) {
        state.shouldPause = true;
        await saveProcessState(state);
        console.log('✅ Storage updated with shouldPause = true');
      }
      sendResponse({ status: 'pausing' });
    })();
    return true;
  }

  // Resume filling işlemi
  if (message.type === 'RESUME_FILLING') {
    console.log('▶️  RESUME signal received - updating storage flag');
    (async () => {
      const state = await getProcessState();
      if (state) {
        state.isPaused = false;
        state.shouldPause = false;
        await saveProcessState(state);
        console.log('✅ Storage updated with isPaused = false');
      }
      sendResponse({ status: 'resumed' });
    })();
    return true;
  }

  // Stop filling işlemi
  if (message.type === 'STOP_FILLING') {
    console.log('⏹️  STOP signal received - updating storage flag');
    (async () => {
      const state = await getProcessState();
      if (state) {
        state.shouldStop = true;
        await saveProcessState(state);
        console.log('✅ Storage updated with shouldStop = true');
      }
      sendResponse({ status: 'stopping' });
    })();
    return true;
  }

  // Normal fill işlemi
  if (message.type !== 'FILL_LOCALIZATIONS') {
    return false;
  }

  console.log('\n🎯 Fill localizations mesajı alındı:', message);

  // Validate required fields for FILL_LOCALIZATIONS
  if (!message.localizations || !message.selectedLanguages) {
    console.error('❌ Missing required fields for FILL_LOCALIZATIONS');
    sendResponse({
      success: false,
      message: 'Missing required fields',
      results: [],
      totalTime: 0,
    });
    return true;
  }

  // Process asynchronously
  (async () => {
    try {
      const response = await fillAllLocalizations(
        message.localizations!,
        message.selectedLanguages!
      );
      sendResponse(response);
    } catch (error) {
      console.error('❌ Fatal error:', error);
      sendResponse({
        success: false,
        message: error instanceof Error ? error.message : 'Bilinmeyen bir hata oluştu',
        results: [],
        totalTime: 0,
      });
    }
  })();

  // Return true to indicate async response
  return true;
});
