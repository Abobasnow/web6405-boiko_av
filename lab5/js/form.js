'use strict';

const COOPERATION_API_URL = 'http://localhost:8000/cooperation';

class FormSubmission {
  #fields;
  #timestamp;

  constructor(fields) {
    this.#fields = Object.freeze({ ...fields });
    this.#timestamp = new Date();
  }

  get fields() { return { ...this.#fields }; }
  get timestamp() { return this.#timestamp; }

  format() {
    const { name, email, cooperationType, experience, comment, agreement } = this.#fields;
    return {
      'Имя': name,
      'Email': email,
      'Тип сотрудничества': cooperationType,
      'Опыт': experience,
      'Комментарий': comment,
      'Согласие': agreement ? 'да' : 'нет',
      'Время отправки': this.#timestamp.toLocaleString('ru-RU'),
    };
  }

  print() {
    console.group('Заявка на сотрудничество');
    console.table([this.format()]);
    console.dir(this.#fields);
    console.groupEnd();
    return this;
  }
}

const form = document.querySelector('.form');
const messageEl = form.querySelector('.form__message');
const submitBtn = form.querySelector('.form__submit');

function showError(inputEl, text) {
  const fieldEl = inputEl.closest('.form__field');
  fieldEl.classList.add('form__field--error');
  fieldEl.classList.remove('form__field--valid');
  fieldEl.querySelector('.form__error').textContent = text;
  fieldEl.querySelector('.form__hint').textContent = '';
}

function showValid(inputEl, hintText) {
  const fieldEl = inputEl.closest('.form__field');
  fieldEl.classList.remove('form__field--error');
  fieldEl.classList.add('form__field--valid');
  fieldEl.querySelector('.form__error').textContent = '';
  fieldEl.querySelector('.form__hint').textContent = hintText;
}

function validateName() {
  const value = form.elements.name.value.trim();
  if (value.length < 2) {
    showError(form.elements.name, `Минимум 2 символа (введено: ${value.length})`);
    return false;
  }
  showValid(form.elements.name, 'Имя корректно');
  return true;
}

function validateEmail() {
  const value = form.elements.email.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    showError(form.elements.email, 'Введите корректный email, например you@example.com');
    return false;
  }
  showValid(form.elements.email, 'Email корректен');
  return true;
}

function validateComment() {
  const length = form.elements.comment.value.trim().length;
  if (length < 20) {
    showError(form.elements.comment, `Минимум 20 символов. Осталось ввести: ${20 - length}`);
    return false;
  }
  showValid(form.elements.comment, `Достаточная длина (${length} симв.)`);
  return true;
}

function validateAgreement() {
  if (!form.elements.agreement.checked) {
    showError(form.elements.agreement, 'Нужно ваше согласие на обработку данных');
    return false;
  }
  showValid(form.elements.agreement, 'Согласие подтверждено');
  return true;
}

function showCooperationHint() {
  const hints = {
    photo: 'Укажите в комментарии, какие виды богомолов на фото.',
    article: 'Напишите тему статьи в комментарии.',
    exhibition: 'Укажите город и даты проведения выставки.',
    other: 'Опишите ваше предложение подробнее.',
  };
  const select = form.elements.cooperationType;
  select.closest('.form__field').querySelector('.form__hint').textContent = hints[select.value] || '';
}

function clearFieldStates() {
  form.querySelectorAll('.form__field').forEach((fieldEl) => {
    fieldEl.classList.remove('form__field--error', 'form__field--valid');
  });
  form.querySelectorAll('.form__error, .form__hint').forEach((el) => {
    el.textContent = '';
  });
}

form.elements.name.addEventListener('input', validateName);
form.elements.email.addEventListener('input', validateEmail);
form.elements.comment.addEventListener('input', validateComment);
form.elements.agreement.addEventListener('change', validateAgreement);
form.elements.cooperationType.addEventListener('change', showCooperationHint);

showCooperationHint();

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  messageEl.className = 'form__message';
  messageEl.textContent = '';

  const checks = [
    validateName(),
    validateEmail(),
    validateComment(),
    validateAgreement(),
  ];

  if (checks.includes(false)) {
    messageEl.textContent = 'Проверьте выделенные поля';
    messageEl.className = 'form__message form__message--error';
    return;
  }

  const data = new FormData(form);
  const fields = {
    name: data.get('name').trim(),
    email: data.get('email').trim(),
    cooperationType: data.get('cooperationType'),
    experience: data.get('experience'),
    comment: data.get('comment').trim(),
    agreement: data.get('agreement') === 'on',
  };

  const submission = new FormSubmission(fields);
  submission.print();

  submitBtn.disabled = true;
  submitBtn.textContent = 'Отправка...';

  try {
    const response = await fetch(COOPERATION_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const serverResult = await response.json();
    console.log('Ответ сервера:', serverResult);

    messageEl.textContent = `Спасибо, ${fields.name}! Заявка отправлена на сервер.`;
    messageEl.className = 'form__message form__message--success';
    form.reset();
    clearFieldStates();
    showCooperationHint();
  } catch (error) {
    console.error('Ошибка отправки:', error);
    messageEl.textContent = `Не удалось отправить заявку (${error.message}). Запустите mock-json-server.`;
    messageEl.className = 'form__message form__message--error';
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Отправить данные';
  }
});