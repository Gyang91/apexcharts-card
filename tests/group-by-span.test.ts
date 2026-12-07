// A 7d graph grouped by 1d with `span.end` must show 7 columns: the span must be
// exactly graph_span long, otherwise _findStartAndEndOfChart() pushes the x-axis
// start to the next bucket. From upstream foXaCe/apexcharts-card 1a1f319 (#212).
import '../src/apexcharts-card';
import { mkHass, mkState } from './fixtures/hass';

const DAY = 24 * 3600 * 1000;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRec = Record<string, any>;

describe('x-axis span with span.end', () => {
  const newCard = (): AnyRec => new (customElements.get('apexcharts-card') as CustomElementConstructor)();

  beforeAll(async () => {
    await customElements.whenDefined('apexcharts-card');
  });

  const setup = (series: AnyRec[]): AnyRec => {
    const card = newCard();
    card.setConfig({ type: 'custom:apexcharts-card', graph_span: '7d', span: { end: 'day' }, series });
    card._hass = mkHass({ 'sensor.steps': mkState('sensor.steps', '1'), 'sensor.goal': mkState('sensor.goal', '1') });
    return card;
  };

  it('spans exactly graph_span and starts the x-axis on the first bucket', () => {
    const card = setup([{ entity: 'sensor.steps', type: 'column', group_by: { func: 'max', duration: '1d' } }]);
    const { start, end } = card._getSpanDates();
    expect(end.getTime() - start.getTime()).toBe(7 * DAY);
    const chart = card._findStartAndEndOfChart(start, end, false);
    expect(chart.start).toBe(start.getTime());
    expect(chart.end).toBe(end.getTime() - DAY);
  });

  it('a raw data_generator series does not prevent the alignment', () => {
    const card = setup([
      { entity: 'sensor.steps', type: 'column', group_by: { func: 'max', duration: '1d' } },
      { entity: 'sensor.goal', type: 'line', group_by: { duration: '1d' }, data_generator: 'return [];' },
    ]);
    const { start, end } = card._getSpanDates();
    const chart = card._findStartAndEndOfChart(start, end, false);
    expect(chart.start).toBe(start.getTime());
    expect(chart.end).toBe(end.getTime() - DAY);
  });

  it('only raw data_generator series: the x-axis is not trimmed', () => {
    const card = setup([{ entity: 'sensor.goal', type: 'line', data_generator: 'return [];' }]);
    const { start, end } = card._getSpanDates();
    const chart = card._findStartAndEndOfChart(start, end, false);
    expect(chart.start).toBe(start.getTime());
    expect(chart.end).toBe(end.getTime());
  });
});
