/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('react-native-webview', () => {
  const ReactNative = require('react');
  const {View} = require('react-native');
  return {
    WebView: ReactNative.forwardRef((props: object, ref: unknown) =>
      ReactNative.createElement(View, {...props, ref}),
    ),
  };
});

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
