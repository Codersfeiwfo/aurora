function applyPhoneMask(root) {
  (root || document).querySelectorAll('input[name="phone"]').forEach((el) => {
    if (el.dataset.masked) return;
    el.dataset.masked = '1';
    const format = (v) => {
      const d = v.replace(/\D/g, '').replace(/^996/, '').slice(0, 9);
      if (!d) return '';
      let out = '+996 (' + d.slice(0, 3);
      if (d.length > 3) out += ') ' + d.slice(3, 5);
      if (d.length > 5) out += '-' + d.slice(5, 7);
      if (d.length > 7) out += '-' + d.slice(7, 9);
      return out;
    };
    el.addEventListener('input', () => { el.value = format(el.value); });
    el.addEventListener('focus', () => { if (!el.value) el.value = '+996 ('; });
  });
}

/*** CALLTOUCH ***/
// (function(w,d,n,c){w.CalltouchDataObject=n;w[n]=function(){w[n]["callbacks"].push(arguments)};if(!w[n]["callbacks"]){w[n]["callbacks"]=[]}w[n]["loaded"]=false;if(typeof c!=="object"){c=[c]}w[n]["counters"]=c;for(var i=0;i<c.length;i+=1){p(c[i])}function p(cId){var a=d.getElementsByTagName("script")[0],s=d.createElement("script"),i=function(){a.parentNode.insertBefore(s,a)},m=typeof Array.prototype.find === 'function',n=m?"init-min.js":"init.js";s.async=true;s.src="https://mod.calltouch.ru/"+n+"?id="+cId;if(w.opera=="[object Opera]"){d.addEventListener("DOMContentLoaded",i,false)}else{i()}}})(window,document,"ct","hpr6xhjv");

/*** SLIDER ***/
class ItcSlider {
  static #EL_WRAPPER = 'wrapper';
  static #EL_ITEMS = 'items';
  static #EL_ITEM = 'item';
  static #EL_ITEM_ACTIVE = 'item-active';
  static #EL_INDICATOR = 'indicator';
  static #EL_INDICATOR_ACTIVE = 'indicator-active';
  static #BTN_PREV = 'btn-prev';
  static #BTN_NEXT = 'btn-next';
  static #BTN_HIDE = 'btn-hide';
  static #TRANSITION_NONE = 'transition-none';
  static #SWIPE_THRESHOLD = 20;
  static #instances = [];

  #config;
  #state;

  /**
   * @param {HTMLElement} el
   * @param {Object} config
   * @param {String} prefix
   */
  constructor(el, config = {}, prefix = 'itc-slider-') {
    this.#state = {
      prefix, // префикс для классов
      el, // элемент который нужно активировать как ItcSlider
      elWrapper: el.querySelector(`.${prefix}${this.constructor.#EL_WRAPPER}`), // элемент с #CLASS_WRAPPER
      elItems: el.querySelector(`.${prefix}${this.constructor.#EL_ITEMS}`), // элемент, в котором находятся слайды
      elListItem: el.querySelectorAll(`.${prefix}${this.constructor.#EL_ITEM}`), // список элементов, являющиеся слайдами
      btnPrev: el.querySelector(`.${prefix}${this.constructor.#BTN_PREV}`), // кнопка, для перехода к предыдущему слайду
      btnNext: el.querySelector(`.${prefix}${this.constructor.#BTN_NEXT}`), // кнопка, для перехода к следующему слайду
      btnClassHide: prefix + this.constructor.#BTN_HIDE, // класс для скрытия кнопки
      exOrderMin: 0,
      exOrderMax: 0,
      exItemMin: null,
      exItemMax: null,
      exTranslateMin: 0,
      exTranslateMax: 0,
      direction: 'next', // направление смены слайдов
      intervalId: null, // id таймера
      isSwiping: false,
      swipeX: 0,
      swipeY: 0,
    };

    this.#config = {
      loop: true, direction: 'next', autoplay: false, interval: 5000, refresh: true, swipe: true, ...config
    };

    this.#init();
    this.#attachEvents();
  }

  /**
   * Статический метод, который возвращает экземпляр ItcSlider, связанный с DOM-элементом
   * @param {HTMLElement} elSlider
   * @returns {?ItcSlider}
   */
  static getInstance(elSlider) {
    const found = this.#instances.find((el) => el.target === elSlider);
    if (found) {
      return found.instance;
    }
    return null;
  }

  /**
   * @param {String|HTMLElement} target
   * @param {Object} config
   * @param {String} prefix
   */
  static getOrCreateInstance(target, config = {}, prefix = 'itc-slider-') {
    const elSlider = typeof target === 'string' ? document.querySelector(target) : target;
    const result = this.getInstance(elSlider);
    if (result) {
      return result;
    }
    const slider = new this(elSlider, config, prefix);
    this.#instances.push({ target: elSlider, instance: slider });
    return slider;
  }

  // статический метод для активирования элементов как ItcSlider на основе data-атрибутов
  static createInstances() {
    document.querySelectorAll('[data-slider="itc-slider"]').forEach((el) => {
      const { dataset } = el;
      const params = {};
      Object.keys(dataset).forEach((key) => {
        if (key === 'slider') {
          return;
        }
        let value = dataset[key];
        value = Number.isNaN(Number(value)) ? value : Number(value);
        value = value === 'true' ? true : value;
        value = value === 'false' ? false : value;
        params[key] = value;
      });
      this.getOrCreateInstance(el, params);
    });
  }

  slideNext() {
    this.#state.direction = 'next';
    this.#move();
  }
  slidePrev() {
    this.#state.direction = 'prev';
    this.#move();
  }
  slideTo(index) {
    this.#moveTo(index);
  }
  reset() {
    this.#reset();
  }

  get autoplay() {
    return {
      // Start autoplay
      start: () => {
        this.#config.autoplay = true;
        this.#autoplay();
      },
      // Stop autoplay
      stop: () => {
        this.#autoplay('stop');
        this.#config.autoplay = false;
      }
    };
  }

  dispose() {
    this.#detachEvents();
    const transitionNoneClass = this.#state.prefix + this.constructor.#TRANSITION_NONE;
    const activeClass = this.#state.prefix + this.constructor.#EL_ITEM_ACTIVE;
    this.#autoplay('stop');
    this.#state.elItems.classList.add(transitionNoneClass);
    this.#state.elItems.style.transform = '';
    this.#state.elListItem.forEach((el) => {
      el.style.transform = '';
      el.classList.remove(activeClass);
    });
    const selIndicators = `${this.#state.prefix}${this.constructor.#EL_INDICATOR_ACTIVE}`;
    document.querySelectorAll(`.${selIndicators}`).forEach((el) => {
      el.classList.remove(selIndicators);
    });
    this.#state.elItems.offsetHeight;
    this.#state.elItems.classList.remove(transitionNoneClass);
    const index = this.constructor.#instances.findIndex((el) => el.target === this.#state.el);
    this.constructor.#instances.splice(index, 1);
  }

  #onClick(e) {
    if (this.#state.isMoving) {
      e.preventDefault();
    }
    if (!(e.target.closest('.itc-slider-btn') || e.target.closest('.itc-slider-indicators'))) {
      return;
    }
    const classBtnPrev = this.#state.prefix + this.constructor.#BTN_PREV;
    const classBtnNext = this.#state.prefix + this.constructor.#BTN_NEXT;
    this.#autoplay('stop');
    if (e.target.closest(`.${classBtnPrev}`) || e.target.closest(`.${classBtnNext}`)) {
      this.#state.direction = e.target.closest(`.${classBtnPrev}`) ? 'prev' : 'next';
      this.#move();
    } else if (e.target.dataset.slideTo) {
      const index = parseInt(e.target.dataset.slideTo, 10);
      this.#moveTo(index);
    }
    this.#config.loop ? this.#autoplay() : null;
  }
  #onMouseEnter() {
    this.#autoplay('stop');
  }
  #onMouseLeave() {
    this.#autoplay();
  }
  #onTransitionStart() {
    if (this.#config.loop) {
      if (this.#state.isBalancing) {
        return;
      }
      this.#state.isBalancing = true;
      window.requestAnimationFrame(() => {
        this.#balanceItems(false);
      });
    }
  }
  #onTransitionEnd() {
    if (this.#config.loop) {
      this.#state.isBalancing = false;
    }
  }
  #onDragStart(e) {
    e.preventDefault();
  }
  #onVisibilityChange() {
    if (document.visibilityState === 'hidden') {
      this.#autoplay('stop');
    } else if (document.visibilityState === 'visible' && this.#config.loop) {
      this.#autoplay();
    }
  }
  #touchStart(e) {
    this.#state.isMoving = false;
    this.#autoplay('stop');
    const event = e.type.search('touch') === 0 ? e.touches[0] : e;
    this.#state.swipeX = event.clientX;
    this.#state.swipeY = event.clientY;
    this.#state.isSwiping = true;
    this.#state.isTouchMoving = false;
  }
  #touchEnd(e) {
    if (!this.#state.isSwiping) {
      return;
    }
    const event = e.type.search('touch') === 0 ? e.changedTouches[0] : e;
    const wrapperRect = this.#state.elWrapper.getBoundingClientRect();
    let clientX = event.clientX < wrapperRect.left ? wrapperRect.left : event.clientX;
    clientX = clientX > wrapperRect.right ? wrapperRect.right : clientX;
    let diffPosX = this.#state.swipeX - clientX;
    if (diffPosX === 0) {
      this.#state.isSwiping = false;
      return;
    }
    if (!this.#config.loop) {
      const isNotMoveFirst = this.#state.activeItems[0] === 1 && diffPosX <= 0;
      const isNotMoveLast = this.#state.activeItems[this.#state.activeItems.length - 1] && diffPosX >= 0;
      if (isNotMoveFirst || isNotMoveLast) {
        diffPosX = 0;
      }
    }
    const value = (diffPosX / this.#state.width) * 100;
    const transitionNoneClass = this.#state.prefix + this.constructor.#TRANSITION_NONE;
    this.#state.elItems.classList.remove(transitionNoneClass);
    if (value > this.constructor.#SWIPE_THRESHOLD) {
      this.#state.direction = 'next';
      let count = 0;
      while (count <= Math.floor(Math.abs(value) - this.constructor.#SWIPE_THRESHOLD) / 100) {
        this.#move();
        count += 1;
      }
    } else if (value < -this.constructor.#SWIPE_THRESHOLD) {
      this.#state.direction = 'prev';
      let count = 0;
      while (count <= Math.floor(Math.abs(value) - this.constructor.#SWIPE_THRESHOLD) / 100) {
        this.#move();
        count += 1;
      }
    } else {
      this.#state.direction = 'none';
      this.#move();
    }
    this.#state.isSwiping = false;
    if (this.#config.loop) {
      this.#autoplay();
    }
    this.#state.isBalancing = false;
  }
  #touchMove(e) {
    if (!this.#state.isSwiping) {
      return;
    }
    this.#state.isMoving = true;
    const event = e.type.search('touch') === 0 ? e.changedTouches[0] : e;
    let diffPosX = this.#state.swipeX - event.clientX;
    const diffPosY = this.#state.swipeY - event.clientY;
    const prevPosX = this.#state.prevPosX ? this.#state.prevPosX : event.clientX;
    const direction = prevPosX > event.clientX ? 'next' : 'prev';
    this.#state.prevPosX = event.clientX;
    if (!this.#state.isTouchMoving) {
      if (Math.abs(diffPosY) > Math.abs(diffPosX) || Math.abs(diffPosX) === 0) {
        this.#state.isSwiping = false;
        return;
      }
      this.#state.isTouchMoving = true;
    }
    e.preventDefault();
    if (!this.#config.loop) {
      const isNotMoveFirst = this.#state.activeItems[0] === 1 && diffPosX <= 0;
      const isNotMoveLast = this.#state.activeItems[this.#state.activeItems.length - 1] && diffPosX >= 0;
      if (isNotMoveFirst || isNotMoveLast) {
        diffPosX /= 4;
      }
    }
    const transitionNoneClass = this.#state.prefix + this.constructor.#TRANSITION_NONE;
    this.#state.elItems.classList.add(transitionNoneClass);
    const translate = this.#state.translate - diffPosX;
    this.#state.elItems.style.transform = `translate3D(${translate}px, 0px, 0.1px)`;
    if (this.#config.loop) {
      this.#state.direction = diffPosX > 0 ? 'next' : 'prev';
      this.#state.direction = direction;
      window.requestAnimationFrame(() => {
        this.#balanceItems(true);
      });
    }
  }
  #attachEvents() {
    this.#state.events = {
      click: [this.#state.el, this.#onClick.bind(this), true],
      mouseenter: [this.#state.el, this.#onMouseEnter.bind(this), true],
      mouseleave: [this.#state.el, this.#onMouseLeave.bind(this), true],
      transitionstart: [this.#state.elItems, this.#onTransitionStart.bind(this), this.#config.loop],
      transitionend: [this.#state.elItems, this.#onTransitionEnd.bind(this), this.#config.loop],
      touchstart: [this.#state.el, this.#touchStart.bind(this), this.#config.swipe],
      mousedown: [this.#state.el, this.#touchStart.bind(this), this.#config.swipe],
      touchend: [document, this.#touchEnd.bind(this), this.#config.swipe],
      mouseup: [document, this.#touchEnd.bind(this), this.#config.swipe],
      touchmove: [this.#state.el, this.#touchMove.bind(this), this.#config.swipe],
      mousemove: [this.#state.el, this.#touchMove.bind(this), this.#config.swipe],
      dragstart: [this.#state.el, this.#onDragStart.bind(this), true],
      visibilitychange: [document, this.#onVisibilityChange.bind(this), true]
    };
    Object.keys(this.#state.events).forEach((type) => {
      if (this.#state.events[type][2]) {
        const el = this.#state.events[type][0];
        const fn = this.#state.events[type][1];
        el.addEventListener(type, fn);
      }
    });
    const resizeObserver = new ResizeObserver((entries) => {
      window.requestAnimationFrame(this.#reset.bind(this));
    });
    resizeObserver.observe(this.#state.elWrapper);
  }
  #detachEvents() {
    Object.keys(this.#state.events).forEach((type) => {
      if (this.#state.events[type][2]) {
        const el = this.#state.events[type][0];
        const fn = this.#state.events[type][1];
        el.removeEventListener(type, fn);
      }
    });
  }
  #autoplay(action) {
    if (!this.#config.autoplay) {
      return;
    }
    if (action === 'stop') {
      clearInterval(this.#state.intervalId);
      this.#state.intervalId = null;
      return;
    }
    if (this.#state.intervalId === null) {
      this.#state.intervalId = setInterval(() => {
        this.#state.direction = this.#config.direction === 'prev' ? 'prev' : 'next';
        this.#move();
      }, this.#config.interval);
    }
  }
  #balanceItems(once = false) {
    if (!this.#state.isBalancing && !once) {
      return;
    }
    const wrapperRect = this.#state.elWrapper.getBoundingClientRect();
    const targetWidth = wrapperRect.width / this.#state.countActiveItems / 2;
    const countItems = this.#state.elListItem.length;
    if (this.#state.direction === 'next') {
      const exItemRectRight = this.#state.exItemMin.getBoundingClientRect().right;
      if (exItemRectRight < wrapperRect.left - targetWidth) {
        const elFound = this.#state.els.find((item) => item.el === this.#state.exItemMin);
        elFound.order = this.#state.exOrderMin + countItems;
        const translate = this.#state.exTranslateMin + countItems * this.#state.width;
        elFound.translate = translate;
        this.#state.exItemMin.style.transform = `translate3D(${translate}px, 0px, 0.1px)`;
        this.#updateExProperties();
      }
    } else {
      const exItemRectLeft = this.#state.exItemMax.getBoundingClientRect().left;
      if (exItemRectLeft > wrapperRect.right + targetWidth) {
        const elFound = this.#state.els.find((item) => item.el === this.#state.exItemMax);
        elFound.order = this.#state.exOrderMax - countItems;
        const translate = this.#state.exTranslateMax - countItems * this.#state.width;
        elFound.translate = translate;
        this.#state.exItemMax.style.transform = `translate3D(${translate}px, 0px, 0.1px)`;
        this.#updateExProperties();
      }
    }
    if (!once) {
      window.requestAnimationFrame(() => {
        this.#balanceItems(false);
      });
    }
  }
  #updateClasses() {
    const activeClass = this.#state.prefix + this.constructor.#EL_ITEM_ACTIVE;
    this.#state.activeItems.forEach((item, index) => {
      if (item) {
        this.#state.elListItem[index].classList.add(activeClass);
      } else {
        this.#state.elListItem[index].classList.remove(activeClass);
      }
      const elListIndicators = this.#state.el.querySelectorAll(`.${this.#state.prefix}${this.constructor.#EL_INDICATOR}`);
      if (elListIndicators.length && item) {
        elListIndicators[index].classList.add(`${this.#state.prefix}${this.constructor.#EL_INDICATOR_ACTIVE}`);
      } else if (elListIndicators.length && !item) {
        elListIndicators[index].classList.remove(`${this.#state.prefix}${this.constructor.#EL_INDICATOR_ACTIVE}`);
      }
    });
  }
  #move() {
    if (this.#state.direction === 'none') {
      const transform = this.#state.translate;
      this.#state.elItems.style.transform = `translate3D(${transform}px, 0px, 0.1px)`;
      return;
    }
    const widthItem = this.#state.direction === 'next' ? -this.#state.width : this.#state.width;
    const transform = this.#state.translate + widthItem;
    if (!this.#config.loop) {
      const limit = this.#state.width * (this.#state.elListItem.length - this.#state.countActiveItems);
      if (transform < -limit || transform > 0) {
        return;
      }
      if (this.#state.btnPrev) {
        this.#state.btnPrev.classList.remove(this.#state.btnClassHide);
        this.#state.btnNext.classList.remove(this.#state.btnClassHide);
      }
      if (this.#state.btnPrev && transform === -limit) {
        this.#state.btnNext.classList.add(this.#state.btnClassHide);
      } else if (this.#state.btnPrev && transform === 0) {
        this.#state.btnPrev.classList.add(this.#state.btnClassHide);
      }
    }
    if (this.#state.direction === 'next') {
      this.#state.activeItems = [...this.#state.activeItems.slice(-1), ...this.#state.activeItems.slice(0, -1)];
    } else {
      this.#state.activeItems = [...this.#state.activeItems.slice(1), ...this.#state.activeItems.slice(0, 1)];
    }
    this.#updateClasses();
    this.#state.translate = transform;
    this.#state.elItems.style.transform = `translate3D(${transform}px, 0px, 0.1px)`;
  }
  #moveTo(index) {
    const delta = this.#state.activeItems.reduce((acc, current, currentIndex) => {
      const diff = current ? index - currentIndex : acc;
      return Math.abs(diff) < Math.abs(acc) ? diff : acc;
    }, this.#state.activeItems.length);
    if (delta !== 0) {
      this.#state.direction = delta > 0 ? 'next' : 'prev';
      for (let i = 0; i < Math.abs(delta); i++) {
        this.#move();
      }
    }
  }

  // приватный метод для выполнения первичной инициализации
  #init() {
    // состояние элементов
    this.#state.els = [];
    // текущее значение translate
    this.#state.translate = 0;
    // позиции активных элементов
    this.#state.activeItems = [];
    // состояние элементов
    this.#state.isBalancing = false;
    // получаем gap между слайдами
    const gap = parseFloat(getComputedStyle(this.#state.elItems).gap) || 0;
    // ширина одного слайда
    this.#state.width = this.#state.elListItem[0].getBoundingClientRect().width + gap;
    // ширина #EL_WRAPPER
    const widthWrapper = this.#state.elWrapper.getBoundingClientRect().width;
    // количество активных элементов
    this.#state.countActiveItems = Math.round(widthWrapper / this.#state.width);
    this.#state.elListItem.forEach((el, index) => {
      el.style.transform = '';
      this.#state.activeItems.push(index < this.#state.countActiveItems ? 1 : 0);
      this.#state.els.push({
        el, index, order: index, translate: 0
      });
    });
    if (this.#config.loop) {
      const lastIndex = this.#state.elListItem.length - 1;
      const translate = -(lastIndex + 1) * this.#state.width;
      this.#state.elListItem[lastIndex].style.transform = `translate3D(${translate}px, 0px, 0.1px)`;
      this.#state.els[lastIndex].order = -1;
      this.#state.els[lastIndex].translate = translate;
      this.#updateExProperties();
    } else if (this.#state.btnPrev) {
      this.#state.btnPrev.classList.add(this.#state.btnClassHide);
    }
    this.#updateClasses();
    this.#autoplay();
  }

  #reset() {
    const transitionNoneClass = this.#state.prefix + this.constructor.#TRANSITION_NONE;
    // получаем gap между слайдами
    const gap = parseFloat(getComputedStyle(this.#state.elItems).gap) || 0;
    // ширина одного слайда
    const widthItem = this.#state.elListItem[0].getBoundingClientRect().width + gap;
    const widthWrapper = this.#state.elWrapper.getBoundingClientRect().width;
    const countActiveEls = Math.round(widthWrapper / widthItem);
    if (widthItem === this.#state.width && countActiveEls === this.#state.countActiveItems) {
      return;
    }
    this.#autoplay('stop');
    this.#state.elItems.classList.add(transitionNoneClass);
    this.#state.elItems.style.transform = 'translate3D(0px, 0px, 0.1px)';
    this.#init();
    window.requestAnimationFrame(() => {
      this.#state.elItems.classList.remove(transitionNoneClass);
    });
  }
  #updateExProperties() {
    const els = this.#state.els.map((item) => item.el);
    const orders = this.#state.els.map((item) => item.order);
    this.#state.exOrderMin = Math.min(...orders);
    this.#state.exOrderMax = Math.max(...orders);
    const min = orders.indexOf(this.#state.exOrderMin);
    const max = orders.indexOf(this.#state.exOrderMax);
    this.#state.exItemMin = els[min];
    this.#state.exItemMax = els[max];
    this.#state.exTranslateMin = this.#state.els[min].translate;
    this.#state.exTranslateMax = this.#state.els[max].translate;
  }
}

ItcSlider.createInstances();
/*** SLIDER ***/

window.onscroll = function () {
  let posTop = (window.pageYOffset !== undefined) ? window.pageYOffset : (document.documentElement || document.body.parentNode || document.body).scrollTop;
  if (Number(posTop) >= 200) {
    document.querySelector("header").classList.add("active")
  } else {
    document.querySelector("header").classList.remove("active")
  }
}

let contactTab = document.querySelectorAll('.js__contacts-tab');
if (location.hash.split('#').pop() && contactTab) {
  contactTab.forEach(item => {
    item.classList.remove('active');
    if (item.getAttribute('data-map') == location.hash.split('#').pop()) {
      item.classList.add('active');
      document.querySelectorAll('.contact__item').forEach(item => item.classList.remove('active'));
      let ItemContactInfo = document.getElementById(location.hash.split('#').pop());
      if (ItemContactInfo) ItemContactInfo.classList.add('active');
    }
  });
}

document.querySelectorAll(".clinics .otzyvy__menu a").forEach(item => {
  item.onclick = function () {
    document.querySelectorAll(".clinics .otzyvy__menu a").forEach(item2 => {
      item2.classList.remove("active")
    });
    this.classList.add("active")
    document.querySelectorAll(".clinics__item").forEach(item2 => {
      item2.setAttribute("style", "display:none")
    });
    document.getElementById(this.getAttribute("item")).setAttribute("style", "display:flex")
    return false;
  }
});

function FormBlack() {
  //form
  let xmlhttp = new XMLHttpRequest();
  xmlhttp.onreadystatechange = function () {
    if (xmlhttp.readyState == XMLHttpRequest.DONE) { // XMLHttpRequest.DONE == 4
      if (xmlhttp.status == 200) {
        document.querySelector(".res-text").innerHTML = "Спасибо за обращение. Мы ответим Вам в самое ближайшее время."
      } else {
        document.querySelector(".res-text").innerHTML = "Спасибо за обращение. Мы ответим Вам в самое ближайшее время."
      }
    }
  };

  const body =
    'fio=' + encodeURIComponent(document.querySelector('.form-contact input[name="name"]').value) +
    '&phoneNumber=' + encodeURIComponent(document.querySelector('.form-contact input[name="phone"]').value) +
    '&requestUrl=' + encodeURIComponent(location.href);
  // 	'&sessionId=' + window.ct('calltracking_params', 'hpr6xhjv').sessionId;

  xmlhttp.open("POST", "https://mail-ilatan.ru/send-mail.php", true);
  xmlhttp.setRequestHeader('Content-type', 'application/x-www-form-urlencoded');
  xmlhttp.send(body);

  // xmlhttp.open("POST", "https://api.calltouch.ru/calls-service/RestAPI/requests/26080/register/", true);
  // xmlhttp.setRequestHeader('Content-type', 'application/x-www-form-urlencoded');
  // xmlhttp.send(body);

  // let xhr = new XMLHttpRequest(),
  // 	data =
  // 		'action=setContact&name=' + document.querySelector('.form-contact input[name="name"]').value +
  // 		'&phone=' + document.querySelector('.form-contact input[name="phone"]').value +
  // 		'&url=' + location.href;
  // xhr.open('POST', '/ajax.php');
  // xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
  // xhr.send(data);

  document.querySelector('.form-contact input[name="name"]').value = '';
  document.querySelector('.form-contact input[name="phone"]').value = '';
  // ym(23976580, 'reachGoal', 'Zapis');
}

function FormReview() {
  const xmlhttp = new XMLHttpRequest();
  xmlhttp.onreadystatechange = function () {
    if (xmlhttp.readyState == XMLHttpRequest.DONE) { // XMLHttpRequest.DONE == 4
      if (xmlhttp.status == 200) {
        document.querySelector(".res-text").innerHTML = xmlhttp.responseText
      }
    }
  }
  xmlhttp.open("POST", "/include/ajaxreview.php", true);
  xmlhttp.setRequestHeader('Content-type', 'application/json; charset=utf-8');
  xmlhttp.send(JSON.stringify({
    "user_name": document.querySelector(".new-review input[name='user_name']").value,
    "user_text": document.querySelector(".new-review textarea[name='user_text']").value,
  })
  );
}

const otvechaemTitle = document.querySelectorAll(".otvechaem__title")
otvechaemTitle.forEach(item => {
  item.onclick = function () {
    this.parentNode.classList.toggle("active")
  }
});

const tsenyBlock = document.querySelectorAll(".tseny-list__title")
tsenyBlock.forEach(item => {
  item.onclick = function () {
    this.parentNode.classList.toggle("active")
  }
});

const tsenySubtitleBlock = document.querySelectorAll(".tseny-sublist__title")
tsenySubtitleBlock.forEach(item => {
  item.onclick = function () {
    this.parentNode.classList.toggle("active")
  }
});

const videoVrachi = document.querySelectorAll(".vracho-video__wrapper"),
  str = '<iframe width="720" height="405" frameborder="0" allowfullscreen></iframe>';
videoVrachi.forEach(item => {
  item.onclick = function () {
    const frm = document.querySelector(".popup-video iframe");
    if (!frm) {
      document.querySelector(".popup-video").insertAdjacentHTML('beforeend', str)
    }
    document.querySelector(".popup-video").classList.add("active")
  }
});

const videoVrachiClose = document.querySelector(".popup-video__close")
if (videoVrachiClose)
  videoVrachiClose.onclick = function () {
    document.querySelector(".popup-video").classList.remove("active")
    document.querySelector(".popup-video iframe").setAttribute("src", "")
  }

const arraySlide = [];
let sliderIndex = 0;
document.querySelectorAll(".slider-item").forEach(item => {
  item.onclick = function () {
    this.parentNode.querySelectorAll(".slider-item").forEach(item => {
      arraySlide.push(item.getAttribute("data-item_image"));
    });
    sliderIndex = arraySlide.indexOf(this.getAttribute("data-item_image"));
    document.querySelector(".popup-gallery").classList.add("active");
    document.querySelector(".popup-gallery img").setAttribute("src", arraySlide[sliderIndex]);
  }
});

if (document.querySelector(".popup-gallery__close"))
  document.querySelector(".popup-gallery__close").onclick = function () {
    document.querySelector(".popup-gallery").classList.remove("active");
  }

const galleryPrev = document.querySelector(".gallery-navi.prev");
if (galleryPrev)
  galleryPrev.onclick = function () {
    sliderIndex -= 1
    if (sliderIndex < 0)
      sliderIndex = arraySlide.length - 1;
    document.querySelector(".popup-gallery img").setAttribute("src", arraySlide[sliderIndex]);
  }

const galleryNext = document.querySelector(".gallery-navi.next")
if (galleryNext)
  galleryNext.onclick = function () {
    sliderIndex += 1
    if (sliderIndex > arraySlide.length - 1)
      sliderIndex = 0
    document.querySelector(".popup-gallery img").setAttribute("src", arraySlide[sliderIndex])
  }

document.addEventListener('DOMContentLoaded', function () {
  contactTab.forEach(e => {
    e.onclick = function () {
      document.querySelectorAll('.contact__item').forEach(e => e.classList.remove('active'));
      let map = this.dataset.map,
        item = document.getElementById(map);
      if (item) item.classList.add('active');
      contactTab.forEach(e => {
        e.classList.remove('active');
        if (e.dataset.map == map) e.classList.add('active');
      });
    }
  });
});

const aktsiiMenu = document.querySelectorAll(".aktsii-menu a")
const aktsiiItem = document.querySelectorAll(".action-item")
aktsiiMenu.forEach(item => {
  item.onclick = function () {
    aktsiiMenu.forEach(item2 => {
      item2.classList.remove("active")
    });
    this.classList.add("active")
    aktsiiItem.forEach(item2 => {
      item2.setAttribute("style", "display: none;")
    });
    aktsiiItem.forEach(item2 => {
      if (!item.getAttribute("itemlist")) {
        item2.setAttribute("style", "")
      } else
        if (item.getAttribute("itemlist").indexOf(item2.getAttribute("data-itemid")) >= 0) {
          item2.setAttribute("style", "")
        }
    });
  }
});

/*** COMPARE SLIDER ***/
const body = document.body;
const sliderList = document.querySelectorAll('.js__works');
sliderList.forEach(function (item) {
  const slider = item.querySelector('.slider');
  const before = item.querySelector('.before');
  const change = item.querySelector('.change');
  const beforeImage = before.querySelector('img');
  let isActive = false;

  document.addEventListener('DOMContentLoaded', () => {
    let width = slider.offsetWidth;
    beforeImage.style.width = `${width}px`;
  });
  change.addEventListener('mousedown', () => {
    isActive = true;
    body.classList.add('compare');
  });
  body.addEventListener('mouseup', () => {
    isActive = false;
    body.classList.remove('compare');
  });
  body.addEventListener('mouseleave', () => {
    isActive = false;
  });

  const beforeAfterSlider = (x) => {
    let shift = Math.max(0, Math.min(x, slider.offsetWidth));
    before.style.width = `${shift}px`;
    change.style.left = `${shift}px`;
  };
  const pauseEvents = (e) => {
    e.stopPropagation();
    e.preventDefault();
    return false;
  };

  body.addEventListener('mousemove', (e) => {
    if (!isActive) {
      return;
    }
    let x = e.pageX;
    x -= slider.getBoundingClientRect().left;
    beforeAfterSlider(x);
    pauseEvents(e);
  });
  change.addEventListener('touchstart', () => {
    isActive = true;
  });
  body.addEventListener('touchend', () => {
    isActive = false;
  });
  body.addEventListener('touchcancel', () => {
    isActive = false;
  });
  body.addEventListener('touchmove', (e) => {
    if (!isActive) {
      return;
    }
    let x, i;

    for (i = 0; i < e.changedTouches.length; i++) {
      x = e.changedTouches[i].pageX;
    }
    x -= slider.getBoundingClientRect().left;
    beforeAfterSlider(x);
    pauseEvents(e);
  });
});
/*** COMPARE SLIDER ***/

document.querySelectorAll(".open-sub").forEach(item => {
  item.onclick = function () {
    document.querySelectorAll(".open-sub").forEach(item => {
      item.classList.remove("active")
    });
    item.classList.add("active")
    document.querySelectorAll(".submenu-list>div").forEach(item => {
      item.setAttribute("style", "display: none")
    });
    document.querySelector("#submenu-list__" + this.getAttribute("data-itemid")).setAttribute("style", "")
    return false
  }
});

let deeplvl = 0
const openleftmenu = document.getElementById("open-leftmenu")
if (openleftmenu)
  openleftmenu.onclick = function () {
    document.querySelector("body").setAttribute("style", "overflow: hidden")
    deeplvl = 0
    document.querySelector(".leftmenu").classList.add("active")
  }

document.querySelectorAll(".close-leftmenu").forEach(item => {
  item.onclick = function () {
    document.querySelector("body").setAttribute("style", "")
    document.querySelectorAll(".leftmenu .active").forEach(item => {
      item.classList.remove("active")
    })
    document.querySelector(".leftmenu").classList.remove("active")
  }
});

document.querySelectorAll(".close-deeps").forEach(item => {
  item.onclick = function () {
    this.parentNode.parentNode.parentNode.classList.remove("active")
  }
});

document.querySelectorAll(".sub-menu").forEach(item => {
  item.onclick = function () {
    document.getElementById(this.getAttribute("data-iditem")).classList.add("active")
    return false;
  }
});

window.onkeydown = function (event) {
  if (event.keyCode == 27) {
    document.querySelector(".popup-gallery").classList.remove("active")
  }
};

let
  tagBody = document.body;

// Header menu submenu list
let parent = document.querySelector('.header-menu'),
  child = document.querySelectorAll('.service__menu a[href="javascript:;"]'),
  menu = document.querySelector('.submenu-list');
child.forEach((item) => {
  item.addEventListener('click', () => {
    let parentRect = parent.getBoundingClientRect(),
      childRect = item.getBoundingClientRect(),
      verticalCoordinateRelativeToParent = childRect.top - parentRect.top,
      topOf = verticalCoordinateRelativeToParent - 65;
    if (topOf <= 0) {
      menu.style.top = '0px'
    } else {
      menu.style.top = topOf + 'px'
    }
  });
});

// Telegram subscribe
let telegramSubscribe = document.getElementById('js__telegram-subscribe');
if (telegramSubscribe && document.cookie.indexOf('tg_sub') < 0)
  setTimeout(() => telegramSubscribe.classList.add('show'), 75000);

// Services detail animation rating
let
  yaItems = document.querySelectorAll('.services-detail-rating__item'),
  yaIndex = 0,
  yaCount = yaItems.length;
if (yaCount)
  setInterval(() => {
    yaItems.forEach(e =>
      e.classList.remove('active')
    );
    yaItems[yaIndex++ % yaCount].classList.add('active');
  }, 2000);

// Open modal
function openModal(data) {
  let scrollWidth = window.innerWidth - document.documentElement.clientWidth;
  tagBody.insertAdjacentHTML('beforeend', '<div class="modal"><svg class="spinner" viewBox="0 0 50 50"><circle class="path" cx="25" cy="25" r="20" fill="none" stroke-width="5"/></svg></div>');
  tagBody.classList.add('open');
  if (scrollWidth != 0) {
    tagBody.style.paddingRight = scrollWidth + 'px';
  }
  (async () => {
    let modal = document.querySelector('.modal'),
      spinner = modal.querySelector('.spinner'),
      response = await fetch('/ajax.php', {
        method: 'POST',
        headers: {
          'Content-type': 'application/x-www-form-urlencoded'
        },
        body: data
      });
    if (response.ok) {
      let result = await response.text();
      modal.insertAdjacentHTML('beforeend', result);
      applyPhoneMask(modal);
      setTimeout(() => {
        spinner.remove();
        modal.classList.add('in');
      }, 300);
      modal.addEventListener('click', (e) => {
        if (e.target.closest('.modal__close') || !e.target.closest('.modal__wrapper')) {
          modal.classList.remove('in');
          setTimeout(() => {
            modal.remove();
            tagBody.removeAttribute('style');
            tagBody.classList.remove('open');
          }, 300);
        }
      });
    }
  })();
}

/*** CLICK ***/
document.addEventListener('click', (e) => {
  // Telegram subscribe close
  if (e.target.closest('#js__telegram-subscribe-close')) {
    telegramSubscribe.classList.remove('show');
    document.cookie = 'tg_sub=1; max-age=86400; path=/';
  }

  // Open modal
  if (e.target.closest('.js__director')) {
    let data = 'action=getDirector';
    openModal(data);
  }

  // Services detail toggle
  if (e.target.closest('.js__services-toggle:not(.active)')) {
    let myThis = e.target.closest('.js__services-toggle:not(.active)'),
      parent = myThis.parentNode,
      next = parent.parentNode.nextElementSibling;
    for (let e of parent.querySelectorAll('li')) e.classList.toggle('active');
    for (let e of next.querySelectorAll('div')) e.classList.toggle('active');
  }

  // Services detail text show
  if (e.target.closest('.js__text')) {
    let myThis = e.target.closest('.js__text'),
      parent = myThis.parentNode.previousElementSibling;
    myThis.classList.toggle('open');
    parent.classList.toggle('hide');
  }

  // Accordion
  if (e.target.closest('.js__accordion')) {
    let myThis = e.target.closest('.js__accordion');
    myThis.classList.toggle('open');
  }

  // Articles detail form faq
  if (e.target.closest('.js__form')) {
    let myThis = e.target.closest('.js__form');
    myThis.classList.toggle('open');
    if (myThis.classList.contains('open')) {
      myThis.nextElementSibling.setAttribute('id', 'form-faq');
    } else {
      myThis.nextElementSibling.removeAttribute('id');
    }
  }
});

/*** SUBMIT ***/
document.addEventListener('submit', (e) => {
  if (e.target.id != 'form-nalog' && e.target.id != 'form-director' && e.target.id != 'form-comment' && e.target.id != 'form-faq') return false;
  e.preventDefault();
  e.submitter.disabled = true;
  e.submitter.insertAdjacentHTML('beforeend', '<svg class="spinner" viewBox="0 0 50 50"><circle class="path" cx="25" cy="25" r="20" fill="none" stroke-width="5"/></svg>');
  let formData = new FormData(e.target);
  switch (e.target.id) {
    case 'form-nalog':
      // let xmlhttp = new XMLHttpRequest();
      // const body = ""+
      // 	"fio="+encodeURIComponent(document.querySelector(".nalog input[name='name-f']").value+document.querySelector(".nalog input[name='name-i']").value+document.querySelector(".nalog input[name='name-o']").value)+
      // 	"&bday="+encodeURIComponent(document.querySelector(".nalog input[name='bday']").value)+
      // 	"&phoneNumber="+encodeURIComponent(document.querySelector(".nalog input[name='phone']").value)+
      // 	"&email="+encodeURIComponent(document.querySelector(".nalog input[name='email']").value)+
      // 	"&nalogstart="+encodeURIComponent(document.querySelector(".nalog input[name='start']").value)+
      // 	"&nalogfin="+encodeURIComponent(document.querySelector(".nalog input[name='end']").value)+
      // 	"&inn="+encodeURIComponent(document.querySelector(".nalog input[name='inn']").value)+
      // 	"&subject="+encodeURIComponent("Заявка налоговый вычет")+
      // 	"&requestUrl="+encodeURIComponent(location.href);

      // xmlhttp.open('POST', 'https://api.calltouch.ru/calls-service/RestAPI/requests/26080/register/', true);
      // xmlhttp.setRequestHeader('Content-type', 'application/x-www-form-urlencoded');
      // xmlhttp.send(body);

      formData.append('action', 'setNalog');
      formData.append('url', window.location.href);
      (async () => {
        let response = await fetch('/ajax.php', {
          method: 'POST',
          body: formData
        });
        if (response.ok) {
          let result = await response.json();
          if (result.success) {
            e.target.innerHTML = '<div class="alert alert-success">' + result.success + '</div>';
          }
          else if (result.error) {
            alert(result.error);
            e.submitter.disabled = false;
            e.submitter.querySelector('.spinner').remove();
          }
        }
      })();
      break;
    case 'form-director':
      formData.append('action', 'setDirector');
      formData.append('url', window.location.href);
      (async () => {
        let response = await fetch('/ajax.php', {
          method: 'POST',
          body: formData
        });
        if (response.ok) {
          let result = await response.json();
          if (result.success) {
            e.target.innerHTML = '<div class="res-text">' + result.success + '</div>';
          }
          else if (result.error) {
            alert(result.error);
            e.submitter.disabled = false;
            e.submitter.querySelector('.spinner').remove();
          }
        }
      })();
      break;
    case 'form-comment':
      formData.append('action', 'setComment');
      formData.append('url', window.location.href);
      (async () => {
        let response = await fetch('/ajax.php', {
          method: 'POST',
          body: formData
        });
        if (response.ok) {
          let result = await response.json();
          if (result.success) {
            e.target.innerHTML = '<div class="alert alert-success">' + result.success + '</div>';
          }
          else if (result.error) {
            alert(result.error);
            e.submitter.disabled = false;
            e.submitter.querySelector('.spinner').remove();
          }
        }
      })();
      break;
    case 'form-faq':
      formData.append('action', 'setFaq');
      formData.append('url', window.location.href);
      (async () => {
        let response = await fetch('/ajax.php', {
          method: 'POST',
          body: formData
        });
        if (response.ok) {
          let result = await response.json();
          if (result.success) {
            e.target.innerHTML = result.success;
          }
          else if (result.error) {
            alert(result.error);
            e.submitter.disabled = false;
            e.submitter.querySelector('.spinner').remove();
          }
        }
      })();
      break;
  }
});

/*** CHANGE ***/
document.addEventListener('change', (e) => {
  // Articles detail form input name
  if (e.target.closest('.articles-detail-faq-form__file input[type="file"]')) {
    let myThis = e.target,
      path = myThis.value.split('\\');
    myThis.previousElementSibling.textContent = path[path.length - 1];
  }
});

/*** OBSERVER ***/
// Gesichtet slider
let el1 = document.querySelector('.gesichtet');
if (el1) {
  let ob = new IntersectionObserver((e, o) => {
    e.forEach(e => {
      if (e.isIntersecting) {
        for (let e of el1.querySelectorAll('.gesichtet__item')) e.style.backgroundImage = 'url(' + e.getAttribute('data-src') + ')';
        o.unobserve(e.target);
      }
    });
  }, {
    threshold: 0
  });
  ob.observe(el1);
}

// Home sale slider
let el2 = document.querySelector('.sale');
if (el2) {
  let ob = new IntersectionObserver((e, o) => {
    e.forEach(e => {
      if (e.isIntersecting) {
        for (let e of el2.querySelectorAll('.sale__wrapper')) e.style.backgroundImage = 'url(' + e.getAttribute('data-src') + ')';
        o.unobserve(e.target);
      }
    });
  }, {
    threshold: 0
  });
  ob.observe(el2);
}

// Services detail text iframe
let el3 = document.querySelector('.services-detail-seotext__text');
if (el3) {
  let ob = new IntersectionObserver((e, o) => {
    e.forEach(e => {
      if (e.isIntersecting) {
        for (let e of el3.querySelectorAll('iframe')) e.setAttribute('src', e.getAttribute('data-src'));
        o.unobserve(e.target);
      }
    });
  }, {
    threshold: 0
  });
  ob.observe(el3);
}

// Articles detail form comment
let el4 = document.querySelector('.articles-detail-comment');
if (el4) {
  let ob = new IntersectionObserver((e, o) => {
    e.forEach(e => {
      if (e.isIntersecting) {
        el4.querySelector('.articles-detail-comment__form').setAttribute('id', 'form-comment');
        o.unobserve(e.target);
      }
    });
  }, {
    threshold: 0
  });
  ob.observe(el4);
}

// Mask Input
applyPhoneMask(document);

document.querySelectorAll('.price-tabs>a').forEach((item) => {
  item.onclick = (e) => {
    let topPosition = document.getElementById(item.getAttribute('block')).offsetTop;

    // Вычитаем 100 пикселей
    window.scroll({
      top: topPosition + 300,
      left: 0,
      behavior: 'smooth', block: 'start'
    });

    return false;
  }
})