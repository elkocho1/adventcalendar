/* wd-advent-calendar · Universal Section (see UNIVERSAL-SECTIONS-REGELWERK.md)
   Custom element: set up in connectedCallback, clean up in disconnectedCallback.
   Editor re-renders replace the element, so no shopify:section:load handling is needed. */

if (!customElements.get('wd-advent-calendar')) {
  const AUTO_OPEN_KEY = 'wd-advent-calendar:auto-opened';
  const EDITOR_STATE_KEY = 'wd-advent-calendar:editor:';
  const instances = new Set();

  const getStorage = (type) => {
    try {
      const storage = window[type];
      const probe = '__wd-advent__';
      storage.setItem(probe, probe);
      storage.removeItem(probe);
      return storage;
    } catch (error) {
      return null;
    }
  };

  const dateKey = (year, month, day) => year * 10000 + month * 100 + day;

  // Date key of a calendar date plus/minus whole days (Date.UTC rolls over month and year).
  const shiftedKey = (year, month, day, days) => {
    const date = new Date(Date.UTC(year, month - 1, day + days));
    return dateKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  };

  const DAY_MS = 86400000;

  // Shop UTC offset from Liquid ('now' | date: '%z', e.g. "+0100") in minutes, or null.
  const parseOffset = (value) => {
    const match = /^([+-])(\d{2}):?(\d{2})$/.exec((value || '').trim());
    if (!match) return null;
    const minutes = Number(match[2]) * 60 + Number(match[3]);
    return match[1] === '-' ? -minutes : minutes;
  };

  // Current date in shop time (offset), fallback Europe/Berlin. msOfDay = ms since local midnight.
  const shopNow = (offsetMinutes) => {
    if (offsetMinutes !== null) {
      const shifted = new Date(Date.now() + offsetMinutes * 60000);
      return {
        year: shifted.getUTCFullYear(),
        month: shifted.getUTCMonth() + 1,
        day: shifted.getUTCDate(),
        msOfDay:
          ((shifted.getUTCHours() * 60 + shifted.getUTCMinutes()) * 60 + shifted.getUTCSeconds()) * 1000 +
          shifted.getUTCMilliseconds(),
      };
    }
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Berlin',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hourCycle: 'h23',
    }).formatToParts(now);
    const part = (type) => Number(parts.find((entry) => entry.type === type).value);
    return {
      year: part('year'),
      month: part('month'),
      day: part('day'),
      msOfDay: ((part('hour') * 60 + part('minute')) * 60 + part('second')) * 1000 + now.getMilliseconds(),
    };
  };

  const parseDayMonth = (value) => {
    const match = /^\s*(\d{1,2})\.(\d{1,2})\.?\s*$/.exec(value || '');
    if (!match) return null;
    const day = Number(match[1]);
    const month = Number(match[2]);
    if (day < 1 || day > 31 || month < 1 || month > 12) return null;
    return { day, month };
  };

  // Editor preview date "TT.MM.JJJJ" (only rendered into the markup under request.design_mode).
  const parseFullDate = (value) => {
    const match = /^\s*(\d{1,2})\.(\d{1,2})\.(\d{4})\s*$/.exec(value || '');
    if (!match) return null;
    const day = Number(match[1]);
    const month = Number(match[2]);
    if (day < 1 || day > 31 || month < 1 || month > 12) return null;
    return { year: Number(match[3]), month, day };
  };

  class WdAdventCalendar extends HTMLElement {
    static elect() {
      const connected = [...instances]
        .filter((element) => element.isConnected)
        .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      connected.forEach((element, index) => element.setActive(index === 0));
    }

    connectedCallback() {
      this.abort?.abort();
      this.abort = new AbortController();

      this.dialog = this.querySelector('dialog');
      this.trigger = this.querySelector('[data-trigger]');
      this.triggerLabel = this.querySelector('[data-trigger-label]');
      this.panel = this.querySelector('[data-panel]');
      this.body = this.querySelector('[data-body]');
      this.detailArea = this.querySelector('[data-detail-area]');
      this.backButton = this.querySelector('[data-back]');
      this.nextLine = this.querySelector('[data-next]');
      this.countdown = this.querySelector('[data-countdown]');
      this.doors = [...this.querySelectorAll('[data-door]')];
      this.panels = [...this.querySelectorAll('[data-detail]')];
      if (!this.dialog || !this.trigger || !this.panel || !this.body) return;

      this.designMode = this.hasAttribute('data-design-mode') || Boolean(window.Shopify && window.Shopify.designMode);
      this.active = null;

      this.computeDates();
      this.applyStates();
      this.bindEvents();
      this.scheduleMidnight();

      instances.add(this);
      WdAdventCalendar.elect();

      if (this.designMode && this.active) this.restoreEditorState();
    }

    disconnectedCallback() {
      if (this.designMode && this.dialog) this.saveEditorState();
      this.abort?.abort();
      clearTimeout(this.autoOpenTimer);
      clearTimeout(this.copyTimer);
      clearTimeout(this.midnightTimer);
      this.stopCountdown();
      this.autoOpenTimer = null;
      this.unlockScroll();
      instances.delete(this);
      WdAdventCalendar.elect();
    }

    text(name) {
      return this.dataset[name] || '';
    }

    computeDates() {
      const year = parseInt(this.dataset.year, 10) || new Date().getFullYear();
      const now = shopNow(parseOffset(this.dataset.shopOffset));
      let today = { year: now.year, month: now.month, day: now.day };
      this.msToMidnight = DAY_MS - now.msOfDay;
      this.previewActive = false;

      if (this.designMode) {
        const preview = parseFullDate(this.dataset.previewDate);
        if (preview) {
          today = preview;
          this.previewActive = true;
        }
      }

      // Door n opens on the first day + (n - 1) days. Liquid writes the validated first day (default 01.12.).
      let first = parseDayMonth(this.dataset.firstDay) || { day: 1, month: 12 };
      if (shiftedKey(year, first.month, first.day, 0) !== dateKey(year, first.month, first.day)) first = { day: 1, month: 12 };
      this.doorKeys = Array.from({ length: 24 }, (_, index) => shiftedKey(year, first.month, first.day, index));

      this.year = year;
      this.today = today;
      this.msOfDay = now.msOfDay;
      this.todayKey = dateKey(today.year, today.month, today.day);
      this.tomorrowKey = shiftedKey(today.year, today.month, today.day, 1);
      const todayIndex = this.doorKeys.indexOf(this.todayKey);
      this.todayDoor = todayIndex === -1 ? null : todayIndex + 1;
      // Liquid only writes the attribute in the editor or in an unpublished/development theme.
      this.previewAllOpen = this.hasAttribute('data-preview-all-open');

      const start = parseDayMonth(this.dataset.start) || { day: 1, month: 12 };
      const end = parseDayMonth(this.dataset.end) || { day: 26, month: 12 };
      const endYear = end.month * 100 + end.day < start.month * 100 + start.day ? year + 1 : year;
      this.inRange =
        this.todayKey >= dateKey(year, start.month, start.day) && this.todayKey <= dateKey(endYear, end.month, end.day);
    }

    applyStates() {
      this.doors.forEach((door) => {
        const day = Number(door.dataset.day);
        const key = this.doorKeys[day - 1];
        let state = 'locked';
        if (key < this.todayKey) state = 'open';
        if (key === this.todayKey) state = 'today';
        if (state === 'locked' && this.previewAllOpen) state = 'open';
        door.dataset.state = state;
        door.setAttribute('aria-label', this.doorLabel(day, state, door));
      });

      const template = this.text('triggerTemplate');
      let label = template;
      if (template.includes('{heute}')) {
        label = this.todayDoor ? template.replace(/\{heute\}/g, String(this.todayDoor)) : this.text('triggerFallback');
      }
      if (this.triggerLabel && label) this.triggerLabel.textContent = label;
      this.updateNextLine();
    }

    // "Tür X öffnet morgen …": only when tomorrow (shop time) has a door.
    updateNextLine() {
      if (!this.nextLine) return;
      const nextIndex = this.doorKeys.indexOf(this.tomorrowKey);
      const next = nextIndex === -1 ? null : nextIndex + 1;
      const template = this.text('textNext');
      this.nextLine.hidden = !(next && template);
      if (next) this.nextLine.textContent = template.replace(/\[nr\]/g, String(next));
    }

    // Countdown to 24.12., 00:00 shop time. Updated every minute, only while the dialog is open.
    updateCountdown() {
      if (!this.countdown) return;
      const { year, month, day } = this.today;
      const days = (Date.UTC(this.year, 11, 24) - Date.UTC(year, month - 1, day)) / DAY_MS;
      const remaining = days * DAY_MS - this.msOfDay;
      const run = this.countdown.querySelector('[data-countdown-run]');
      const done = this.countdown.querySelector('[data-countdown-done]');
      this.countdown.hidden = false;
      run.hidden = remaining <= 0;
      done.hidden = remaining > 0;
      if (remaining <= 0) return;

      const totalMinutes = Math.floor(remaining / 60000);
      const parts = [
        ['days', Math.floor(totalMinutes / 1440), 'textDays'],
        ['hours', Math.floor((totalMinutes % 1440) / 60), 'textHours'],
        ['minutes', totalMinutes % 60, 'textMinutes'],
      ];
      parts.forEach(([name, value]) => {
        const box = this.countdown.querySelector(`[data-countdown-${name}]`);
        if (box) box.textContent = String(value).padStart(2, '0');
      });
      // One sentence for screen readers (the boxes are aria-hidden), no live region.
      const sentence = parts.map(([, value, label]) => `${value} ${this.text(label)}`).join(', ');
      this.countdown.querySelector('[data-countdown-text]').textContent = `${sentence} ${this.text('textUntil')}`;
    }

    startCountdown() {
      this.stopCountdown();
      if (!this.countdown) return;
      const tick = () => {
        // refresh() also applies a day change to the doors (a tick may cross midnight).
        this.refresh();
        this.updateCountdown();
        // Next full minute in shop time, plus a small buffer.
        this.countdownTimer = setTimeout(tick, 60000 - (this.msOfDay % 60000) + 50);
      };
      tick();
    }

    stopCountdown() {
      clearTimeout(this.countdownTimer);
      this.countdownTimer = null;
    }

    doorLabel(day, state, door) {
      const prefix = `${this.text('textDoor')} ${day}`;
      if (state === 'today') return `${prefix}, ${this.text('textToday')}`;
      if (state === 'locked') return `${prefix}, ${this.text('textLocked').replace('[datum]', door.dataset.date)}`;
      const info = door.dataset.info ? `: ${door.dataset.info}` : '';
      return `${prefix}, ${this.text('textOpen')}${info}`;
    }

    bindEvents() {
      const { signal } = this.abort;

      this.trigger.addEventListener('click', () => this.open(), { signal });
      this.querySelector('[data-close]')?.addEventListener('click', () => this.dialog.close(), { signal });

      // Click on the transparent dialog area (outside the panel) closes it.
      this.dialog.addEventListener(
        'click',
        (event) => {
          if (event.target === this.dialog) this.dialog.close();
        },
        { signal }
      );
      this.dialog.addEventListener('close', () => this.onClose(), { signal });

      this.doors.forEach((door) => {
        door.addEventListener('click', () => this.select(Number(door.dataset.day), { showDetail: true, focus: true }), {
          signal,
        });
      });

      this.backButton?.addEventListener('click', () => this.showGrid(true), { signal });

      this.addEventListener(
        'click',
        (event) => {
          const button = event.target.closest('[data-copy]');
          if (button && this.contains(button)) this.copy(button);
        },
        { signal }
      );

      // Re-check "today" when the tab becomes visible again or the page returns from the bfcache.
      document.addEventListener(
        'visibilitychange',
        () => {
          if (document.visibilityState === 'visible') this.refresh();
        },
        { signal }
      );
      window.addEventListener('pageshow', () => this.refresh(), { signal });

      if (this.designMode) {
        document.addEventListener('shopify:block:select', (event) => this.onBlockSelect(event), { signal });
      }
    }

    // Recompute "today"; on a day change update doors and trigger in place (no view, scroll or focus change).
    refresh() {
      if (!this.isConnected || !this.dialog) return;
      const previousKey = this.todayKey;
      this.computeDates();
      this.scheduleMidnight();
      if (this.dialog.open) this.updateCountdown();
      if (this.todayKey === previousKey) return;

      const selected = this.doors.find((door) => Number(door.dataset.day) === this.selectedDay);
      const previousState = selected?.dataset.state;
      this.applyStates();
      this.updateTrigger();
      if (this.dialog.open && selected && selected.dataset.state !== previousState) {
        this.select(this.selectedDay, { showDetail: false, focus: false });
      }
      if (this.active) this.scheduleAutoOpen();
    }

    // Timer to the next midnight in shop time (+1 s buffer). Not needed while an editor preview date is set.
    scheduleMidnight() {
      clearTimeout(this.midnightTimer);
      this.midnightTimer = null;
      if (this.previewActive || !this.isConnected) return;
      this.midnightTimer = setTimeout(() => this.refresh(), Math.max(1000, this.msToMidnight + 1000));
    }

    updateTrigger() {
      this.trigger.hidden = !(this.active && (this.designMode || this.inRange));
    }

    setActive(active) {
      if (this.active === active) return;
      this.active = active;
      this.toggleAttribute('data-inactive', !active);
      this.updateTrigger();

      if (active) {
        this.scheduleAutoOpen();
      } else {
        clearTimeout(this.autoOpenTimer);
        this.autoOpenTimer = null;
        if (this.dialog.open) this.dialog.close();
      }
    }

    defaultDay() {
      if (this.todayDoor) return this.todayDoor;
      const openDays = this.doors.filter((door) => door.dataset.state === 'open').map((door) => Number(door.dataset.day));
      return openDays.length ? Math.max(...openDays) : 1;
    }

    open({ day } = {}) {
      if (this.dialog.open) return;
      this.refresh();
      this.returnFocus = document.activeElement;
      this.showGrid(false);
      this.select(day || this.defaultDay(), { showDetail: false, focus: false });
      this.lockScroll();
      this.startCountdown();
      this.dialog.showModal();
      const current = this.doors.find((door) => door.getAttribute('aria-current') === 'true');
      (current || this.querySelector('[data-close]'))?.focus({ preventScroll: true });
    }

    onClose() {
      this.stopCountdown();
      this.unlockScroll();
      const target = this.trigger.hidden ? this.returnFocus : this.trigger;
      if (target && target.isConnected && typeof target.focus === 'function') target.focus({ preventScroll: true });
    }

    select(day, { showDetail = false, focus = false } = {}) {
      const door = this.doors.find((entry) => Number(entry.dataset.day) === day);
      if (!door) return;
      this.selectedDay = day;

      this.doors.forEach((entry) => {
        if (entry === door) entry.setAttribute('aria-current', 'true');
        else entry.removeAttribute('aria-current');
      });

      this.panels.forEach((panel) => {
        panel.hidden = true;
      });

      let panel;
      if (door.dataset.state === 'locked') {
        panel = this.querySelector('[data-detail="locked"]');
        const lockedText = panel?.querySelector('[data-locked-text]');
        if (lockedText) {
          lockedText.textContent = this.text('textLockedDetail')
            .replace('[nr]', String(day))
            .replace('[datum]', door.dataset.date);
        }
      } else {
        panel = this.querySelector(`[data-detail="${day}"]`);
        if (!panel) {
          panel = this.querySelector('[data-detail="empty"]');
          const emptyText = panel?.querySelector('[data-empty-text]');
          if (emptyText) emptyText.textContent = `${this.text('textDoor')} ${day} · ${door.dataset.date}`;
        }
      }
      if (panel) panel.hidden = false;

      if (showDetail) {
        this.panel.dataset.view = 'detail';
        if (this.detailArea) this.detailArea.scrollTop = 0;
        // Stacked layout (below 990 px): the back button is visible, move focus into the detail view.
        if (focus && this.backButton && this.backButton.offsetParent !== null) {
          this.body.scrollTop = 0;
          this.detailArea?.focus({ preventScroll: true });
        }
      }
    }

    showGrid(focusDoor) {
      this.panel.dataset.view = 'grid';
      if (focusDoor) {
        const door = this.doors.find((entry) => Number(entry.dataset.day) === this.selectedDay);
        door?.focus({ preventScroll: false });
      }
    }

    lockScroll() {
      if (this.scrollLocked) return;
      const html = document.documentElement;
      this.previousOverflow = html.style.overflow;
      this.previousGutter = html.style.scrollbarGutter;
      const hasScrollbar = window.innerWidth > html.clientWidth;
      html.style.overflow = 'hidden';
      if (hasScrollbar) html.style.scrollbarGutter = 'stable';
      this.scrollLocked = true;
    }

    unlockScroll() {
      if (!this.scrollLocked) return;
      const html = document.documentElement;
      html.style.overflow = this.previousOverflow || '';
      html.style.scrollbarGutter = this.previousGutter || '';
      this.scrollLocked = false;
    }

    scheduleAutoOpen() {
      if (this.designMode || !this.hasAttribute('data-auto-open') || !this.inRange || this.autoOpenTimer) return;
      const storage = getStorage('localStorage');
      if (!storage) return; // without storage "once per day" cannot be guaranteed
      const stamp = String(this.todayKey);
      try {
        if (storage.getItem(AUTO_OPEN_KEY) === stamp) return;
      } catch (error) {
        return;
      }

      const delay = Math.max(0, parseInt(this.dataset.autoOpen, 10) || 0) * 1000;
      const attempt = () => {
        this.autoOpenTimer = null;
        if (!this.active || !this.isConnected) return;
        // Wait while Shopify's consent banner or another modal is showing, the popup would cover it.
        if (WdAdventCalendar.consentBannerVisible() || document.querySelector('dialog[open]')) {
          this.autoOpenTimer = setTimeout(attempt, 2000);
          return;
        }
        try {
          storage.setItem(AUTO_OPEN_KEY, stamp);
        } catch (error) {
          return;
        }
        this.open();
      };
      this.autoOpenTimer = setTimeout(attempt, delay);
    }

    static consentBannerVisible() {
      const banner = document.getElementById('shopify-pc__banner');
      if (!banner) return false;
      const style = getComputedStyle(banner);
      return style.display !== 'none' && style.visibility !== 'hidden' && banner.getClientRects().length > 0;
    }

    async copy(button) {
      const code = button.dataset.copy || '';
      if (!code) return;
      let copied = false;
      try {
        await navigator.clipboard.writeText(code);
        copied = true;
      } catch (error) {
        copied = this.legacyCopy(code, button);
      }
      if (!copied) return;

      const status = button.closest('[data-detail]')?.querySelector('[data-copy-status]');
      button.textContent = this.text('textCopied');
      if (status) status.textContent = this.text('textCopied');

      clearTimeout(this.copyTimer);
      this.copyTimer = setTimeout(() => {
        button.textContent = this.text('textCopy');
        if (status) status.textContent = '';
      }, 2500);
    }

    legacyCopy(code, anchor) {
      const field = document.createElement('textarea');
      field.value = code;
      field.setAttribute('readonly', '');
      field.style.position = 'absolute';
      field.style.opacity = '0';
      anchor.parentNode.appendChild(field);
      field.select();
      let copied = false;
      try {
        copied = document.execCommand('copy');
      } catch (error) {
        copied = false;
      }
      field.remove();
      anchor.focus({ preventScroll: true });
      return copied;
    }

    onBlockSelect(event) {
      if (event.detail?.sectionId !== this.dataset.sectionId || !this.active) return;
      const element = event.target instanceof Element ? event.target.closest('[data-day], [data-texts]') : null;
      if (!element) return;
      // Block "Texte (Popup)": open the popup in the grid view.
      if (element.hasAttribute('data-texts')) {
        if (this.dialog.open) this.showGrid(false);
        else this.open();
        return;
      }
      const day = Number(element.dataset.day);
      if (!this.dialog.open) this.open({ day });
      this.select(day, { showDetail: true });
    }

    saveEditorState() {
      const storage = getStorage('sessionStorage');
      if (!storage) return;
      try {
        storage.setItem(
          EDITOR_STATE_KEY + this.dataset.sectionId,
          JSON.stringify({ open: this.dialog.open, day: this.selectedDay, view: this.panel?.dataset.view })
        );
      } catch (error) {
        /* ignore */
      }
    }

    restoreEditorState() {
      const storage = getStorage('sessionStorage');
      if (!storage) return;
      let state = null;
      try {
        state = JSON.parse(storage.getItem(EDITOR_STATE_KEY + this.dataset.sectionId) || 'null');
        storage.removeItem(EDITOR_STATE_KEY + this.dataset.sectionId);
      } catch (error) {
        state = null;
      }
      if (!state || !state.open) return;
      this.open({ day: state.day });
      if (state.view === 'detail' && state.day) this.select(state.day, { showDetail: true });
    }
  }

  customElements.define('wd-advent-calendar', WdAdventCalendar);
}
