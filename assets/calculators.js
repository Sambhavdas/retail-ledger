'use strict';

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR'
});
const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
function money(paise) {
  if (typeof paise === 'bigint') {
    const fraction = String(paise % 100n).padStart(2, '0');
    return rupees.formatToParts(paise / 100n)
      .map(part => part.type === 'fraction' ? fraction : part.value).join('');
  }
  return rupees.format(paise / 100);
}
const percent = value => number.format(value) + '%';

function calculate(tool, values) {
  const { price, cost, first, second, fixed } = values;
  const profit = price - cost;

  if (tool === 'profit-margin') {
    return [
      ['Gross profit per unit', money(profit)],
      ['Gross margin', percent(profit / price * 100)],
      ['Markup', cost ? percent(profit / cost * 100) : 'Undefined at zero cost']
    ];
  }

  if (tool === 'discount-impact') {
    const firstPrice = Math.round(price * (10000 - first) / 10000);
    const secondPrice = Math.round(price * (10000 - second) / 10000);
    return [
      [percent(first / 100) + ' offer price', money(firstPrice)],
      ['Gross profit with first offer', money(firstPrice - cost)],
      [percent(second / 100) + ' offer price', money(secondPrice)],
      ['Gross profit with second offer', money(secondPrice - cost)],
      ['Profit change (second − first)', money(secondPrice - firstPrice)]
    ];
  }

  const contribution = ['Contribution per unit', money(profit)];
  if (profit <= 0 && fixed > 0) {
    return [contribution, ['Break-even units', 'No positive sales target covers costs at this price']];
  }
  const units = fixed === 0 ? 0 : Math.ceil(fixed / profit);
  return [
    contribution,
    ['Monthly break-even units', number.format(units)],
    ['Sales at that target', money(BigInt(units) * BigInt(price))]
  ];
}

const form = document.querySelector('form[data-tool]');
const inputs = [...form.querySelectorAll('input')];
const error = document.querySelector('#error');
const result = document.querySelector('#result');

function clearFeedback() {
  error.hidden = true;
  error.textContent = '';
  inputs.forEach(input => {
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  });
  result.textContent = 'Enter your figures to see an estimate.';
}

function runCalculator() {
  clearFeedback();
  const values = {};
  for (const input of inputs) {
    const raw = input.value.trim();
    const label = input.labels[0].textContent;
    const isDiscount = input.name === 'first' || input.name === 'second';
    const minimum = input.name === 'price' ? 0.01 : 0;
    const maximum = isDiscount ? 100 : 100000000;
    const value = Number(raw);
    if (!/^\d+(?:\.\d{1,2})?$/.test(raw) || value < minimum || value > maximum) {
      error.textContent = label + ' needs a number from ' + number.format(minimum)
        + ' to ' + number.format(maximum) + ' with up to two decimal places.';
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', 'error');
      error.hidden = false;
      input.focus();
      return;
    }
    values[input.name] = Math.round(value * 100);
  }
  const list = document.createElement('dl');
  for (const [label, value] of calculate(form.dataset.tool, values)) {
    const row = document.createElement('div');
    const title = document.createElement('dt');
    const output = document.createElement('dd');
    title.textContent = label;
    output.textContent = value;
    row.append(title, output);
    list.append(row);
  }
  result.replaceChildren(list);
}

form.addEventListener('submit', event => {
  event.preventDefault();
  runCalculator();
});
form.addEventListener('reset', clearFeedback);
form.addEventListener('input', () => {
  clearFeedback();
});
document.querySelector('#example').addEventListener('click', () => {
  inputs.forEach(input => {
    input.value = input.dataset.example;
  });
  runCalculator();
});
