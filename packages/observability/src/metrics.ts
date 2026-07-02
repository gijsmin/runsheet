import {
  type Counter,
  type Histogram,
  type MetricAttributes,
  type MetricOptions,
  metrics,
  type ObservableCallback,
  type ObservableGauge,
} from "@opentelemetry/api";

const METER_NAME = "@runsheet/observability";

/** Creates a counter from the shared Runsheet meter. */
export const counter = <A extends MetricAttributes = MetricAttributes>(
  name: string,
  options?: MetricOptions,
): Counter<A> => metrics.getMeter(METER_NAME).createCounter<A>(name, options);

/** Creates a histogram from the shared Runsheet meter. */
export const histogram = <A extends MetricAttributes = MetricAttributes>(
  name: string,
  options?: MetricOptions,
): Histogram<A> =>
  metrics.getMeter(METER_NAME).createHistogram<A>(name, options);

/** Creates an observable gauge and registers its callback. */
export const observableGauge = <A extends MetricAttributes = MetricAttributes>(
  name: string,
  callback: ObservableCallback<A>,
  options?: MetricOptions,
): ObservableGauge<A> => {
  const gauge = metrics
    .getMeter(METER_NAME)
    .createObservableGauge<A>(name, options);
  gauge.addCallback(callback);
  return gauge;
};
