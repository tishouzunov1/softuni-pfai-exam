import { parseDate } from './calculator.js';

export const messages = {
  "en": {
    "pageTitle": "Sales funnel calculator",
    "homeLabel": "LeadPredictor home",
    "campaign": "Your campaign",
    "language": "Language",
    "currency": "Currency",
    "start": "Campaign Start",
    "end": "Campaign End",
    "revenue": "Total Revenue",
    "order": "Avg. Order Value",
    "currencyHint": "Currency changes the display unit, not the exchange rate.",
    "forecast": "Sales forecast",
    "prospects": "Prospects",
    "leads": "Leads",
    "customers": "Customers",
    "ratesTitle": "Response rates",
    "leadRate": "Lead Response Rate",
    "leadRateHint": "Leads that become customers",
    "prospectRate": "Prospect Response Rate",
    "prospectRateHint": "Prospects that become leads",
    "moneyError": "Enter an amount between 0.01 and 1,000,000,000,000.",
    "dateError": "Enter valid dates between 2000 and 2100.",
    "dateOrderError": "End date must be on or after the start date.",
    "dateLengthError": "Keep your campaign within 24 months.",
    "rateError": "Choose a response rate from 1% to 100%.",
    "sizeError": "This plan exceeds the supported number of people. Lower the goal or increase the order value.",
    "invalid": "Update the highlighted fields to see your forecast.",
    "people": "people",
    "month": "Month",
    "chartLabel": "Cumulative monthly sales targets. Focus a month to explore its totals.",
    "currencies": {
      "USD": "$ US Dollar",
      "EUR": "€ Euro",
      "BGN": "лв. Bulgarian Lev",
      "GBP": "£ British Pound"
    },
    "monthsAxis": "Months"
  },
  "bg": {
    "pageTitle": "Калкулатор за продажби",
    "homeLabel": "Начална страница на LeadPredictor",
    "campaign": "Вашата кампания",
    "language": "Език",
    "currency": "Валута",
    "start": "Начало на кампанията",
    "end": "Край на кампанията",
    "revenue": "Целеви оборот",
    "order": "Средна стойност на поръчката",
    "currencyHint": "Валутата променя мерната единица, без превалутиране.",
    "forecast": "Прогноза за продажбите",
    "prospects": "Контакти",
    "leads": "Потенциални клиенти",
    "customers": "Клиенти",
    "ratesTitle": "Проценти на отговор",
    "leadRate": "Отговори от потенциални клиенти",
    "leadRateHint": "Потенциални клиенти, които купуват",
    "prospectRate": "Отговори от контакти",
    "prospectRateHint": "Контакти, които проявяват интерес",
    "moneyError": "Въведете сума между 0,01 и 1 000 000 000 000.",
    "dateError": "Въведете валидни дати между 2000 и 2100 г.",
    "dateOrderError": "Крайната дата трябва да е на или след началната.",
    "dateLengthError": "Кампанията трябва да е в рамките на 24 месеца.",
    "rateError": "Изберете процент на отговор от 1% до 100%.",
    "sizeError": "Планът надхвърля допустимия брой хора. Намалете целта или увеличете средната поръчка.",
    "invalid": "Коригирайте отбелязаните полета, за да видите прогнозата.",
    "people": "души",
    "month": "Месец",
    "chartLabel": "Месечни цели с натрупване. Изберете месец, за да видите стойностите.",
    "currencies": {
      "USD": "$ Щатски долар",
      "EUR": "€ Евро",
      "BGN": "лв. Български лев",
      "GBP": "£ Британска лира"
    },
    "monthsAxis": "Месеци"
  },
  "es": {
    "pageTitle": "Calculadora del embudo de ventas",
    "homeLabel": "Inicio de LeadPredictor",
    "campaign": "Tu campaña",
    "language": "Idioma",
    "currency": "Moneda",
    "start": "Inicio de campaña",
    "end": "Fin de campaña",
    "revenue": "Ingresos totales",
    "order": "Valor medio del pedido",
    "currencyHint": "La moneda cambia la unidad mostrada, sin convertir los importes.",
    "forecast": "Previsión de ventas",
    "prospects": "Contactos",
    "leads": "Interesados",
    "customers": "Clientes",
    "ratesTitle": "Tasas de respuesta",
    "leadRate": "Respuesta de interesados",
    "leadRateHint": "Interesados que se convierten en clientes",
    "prospectRate": "Respuesta de contactos",
    "prospectRateHint": "Contactos que muestran interés",
    "moneyError": "Introduce un importe entre 0,01 y 1.000.000.000.000.",
    "dateError": "Introduce fechas válidas entre los años 2000 y 2100.",
    "dateOrderError": "La fecha de fin debe ser igual o posterior a la de inicio.",
    "dateLengthError": "La campaña no debe superar los 24 meses.",
    "rateError": "Elige una tasa de respuesta entre el 1 % y el 100 %.",
    "sizeError": "El plan supera el número de personas admitido. Reduce los ingresos previstos o aumenta el valor medio del pedido.",
    "invalid": "Corrige los campos resaltados para ver la previsión.",
    "people": "personas",
    "month": "Mes",
    "chartLabel": "Objetivos de ventas mensuales acumulados. Selecciona un mes para consultar sus totales.",
    "currencies": {
      "USD": "$ Dólar estadounidense",
      "EUR": "€ Euro",
      "BGN": "лв. Lev búlgaro",
      "GBP": "£ Libra esterlina"
    },
    "monthsAxis": "Meses"
  }
};

export const locales = Object.freeze({ en: 'en-US', bg: 'bg-BG', es: 'es-ES' });

// Intl's Bulgarian "short" month is numeric, so use textual abbreviations here.
const bulgarianMonths = ['яну', 'фев', 'мар', 'апр', 'май', 'юни', 'юли', 'авг', 'сеп', 'окт', 'ное', 'дек'];

export function formatCampaignDate(isoDate, language = 'en') {
  if (typeof isoDate !== 'string') return '';
  const parsed = parseDate(isoDate);
  if (!parsed) return '';
  const month = language === 'bg'
    ? bulgarianMonths[parsed.getUTCMonth()]
    : new Intl.DateTimeFormat(locales[language] ?? locales.en, {
      month: 'short', timeZone: 'UTC'
    }).format(parsed);
  return `${isoDate.slice(8, 10)}-${month}-${isoDate.slice(0, 4)}`;
}

// Shared by the UI and localization tests. Formatting never changes input values.
export function createFormatters(language) {
  const locale = locales[language] ?? locales.en;
  const integer = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const percentage = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 });
  const rate = new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
  return {
    campaignDate: value => formatCampaignDate(value, language),
    number: value => integer.format(value),
    percent: value => percentage.format(value),
    rate: value => rate.format(value),
    compact: value => compact.format(value),
    date: (value, options = {}) => new Intl.DateTimeFormat(locale, {
      day: 'numeric', month: 'short', timeZone: 'UTC', ...options
    }).format(value),
    currencySymbol: currency => new Intl.NumberFormat(locale, { style: 'currency', currency })
      .formatToParts(0).find(part => part.type === 'currency').value
  };
}
