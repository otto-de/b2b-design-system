import { newE2EPage } from '@stencil/core/testing';

describe('B2B-Input', () => {
  let page;

  beforeEach(async () => {
    page = await newE2EPage();
    await page.setContent(`
      <b2b-input></b2b-input>
    `);
  });

  it('should register input text when enabled', async () => {
    let inputElement = await page.find('b2b-input');

    const nativeInput = await page.find('b2b-input >>> input');
    await nativeInput.type('a value');

    inputElement = await page.find('b2b-input');
    let inputValue = inputElement.getAttribute('value');
    expect(inputValue).toBe('a value');
  });

  it('should not receive input text when disabled', async () => {
    const inputElement = await page.find('b2b-input');

    inputElement.setAttribute('disabled', true);
    await page.waitForChanges();

    const nativeInput = await page.find('b2b-input >>> input');
    await nativeInput.type('a value');

    let inputValue = inputElement.getAttribute('value');
    expect(inputValue).toBe(null);
  });

  it('should clear input when cleared called', async () => {
    let inputElement = await page.find('b2b-input');

    const nativeInput = await page.find('b2b-input >>> input');
    await nativeInput.type('a value');

    inputElement = await page.find('b2b-input');
    let inputValue = inputElement.getAttribute('value');
    expect(inputValue).toBe('a value');

    await inputElement.callMethod('clearInput');
    await page.waitForChanges();

    inputElement = await page.find('b2b-input');
    inputValue = inputElement.getAttribute('value');
    expect(inputValue).toBe('');
  });

  it('should emit an empty value when cleared', async () => {
    const onInputEventSpy = await page.spyOnEvent('b2b-input');

    const inputElement = await page.find('b2b-input');
    await inputElement.callMethod('clearInput');

    expect(onInputEventSpy).toHaveReceivedEventDetail({ value: '' });
  });

  it('should keep the next control in place when toggling an error', async () => {
    const input = await page.find('b2b-input');
    input.setAttribute('error', 'Invalid email');
    await page.waitForChanges();
    await page.evaluate(() => {
      document.body.appendChild(document.createElement('button'));
    });
    const buttonTop = () =>
      page.$eval('button', button => button.getBoundingClientRect().top);
    const initialTop = await buttonTop();
    await input.setProperty('invalid', true);
    await page.waitForChanges();
    expect(await buttonTop()).toBe(initialTop);
    const error = await page.find('b2b-input >>> span');
    expect(error).toEqualText('Invalid email');
    expect(await error.isVisible()).toBe(true);

    await input.setProperty('invalid', false);
    await page.waitForChanges();
    expect(await buttonTop()).toBe(initialTop);
    expect(await error.isVisible()).toBe(false);
  });

  it('should reserve the taller message when hint and error wrap differently', async () => {
    const input = await page.find('b2b-input');
    input.setAttribute('style', 'width: 150px');
    input.setAttribute('hint', 'Optional');
    input.setAttribute(
      'error',
      'Enter the full phone number including the country code.',
    );
    await page.waitForChanges();
    const height = () =>
      page.$eval('b2b-input', el => el.getBoundingClientRect().height);
    const initialHeight = await height();
    const hint = await page.find('b2b-input >>> span');
    expect(await hint.isVisible()).toBe(true);

    await input.setProperty('invalid', true);
    await page.waitForChanges();
    expect(await height()).toBe(initialHeight);
    expect(await hint.isVisible()).toBe(false);
    const error = await page.find('b2b-input >>> span:last-child');
    expect(await error.isVisible()).toBe(true);
  });

  it('should skip the hint link while the error is visible', async () => {
    const slotPage = await newE2EPage();
    await slotPage.setContent(`
      <b2b-input error="Invalid email">
        <span slot="hint"><b2b-anchor href="#help">Help</b2b-anchor></span>
      </b2b-input>
      <button>Continue</button>
    `);
    const input = await slotPage.find('b2b-input');
    const nextControl = async () => {
      await input.callMethod('setFocus');
      await slotPage.keyboard.press('Tab');
      return slotPage.evaluate(() => document.activeElement.tagName);
    };

    expect(await nextControl()).toBe('B2B-ANCHOR');
    await input.setProperty('invalid', true);
    await slotPage.waitForChanges();
    expect(await nextControl()).toBe('BUTTON');

    await input.setProperty('invalid', false);
    await slotPage.waitForChanges();
    expect(await nextControl()).toBe('B2B-ANCHOR');
  });

  it('should use label slot when provided', async () => {
    const slotPage = await newE2EPage();
    await slotPage.setContent(`
      <b2b-input>
        <span slot="label">Label Slot</span>
      </b2b-input>
    `);

    const labelElement = await slotPage.find('span');

    expect(labelElement).toEqualText('Label Slot');
  });

  it('should use hint slot when provided', async () => {
    const slotPage = await newE2EPage();
    await slotPage.setContent(`
      <b2b-input>
        <span slot="hint">Hint Slot<b2b-anchor href="https://example.com">Hello World!</b2b-anchor></span>
      </b2b-input>
    `);

    await slotPage.waitForChanges();

    const outerHTML = await slotPage.evaluate(() => {
      const span = document.querySelector('span[slot="hint"]');
      return span.outerHTML;
    });

    expect(outerHTML).toBe(
      '<span slot="hint">Hint Slot<b2b-anchor href="https://example.com" class="hydrated">Hello World!</b2b-anchor></span>',
    );
  });

  it('should not display unsupported elements in the hint slot', async () => {
    const slotPage = await newE2EPage();
    await slotPage.setContent(`
      <b2b-input>
        <span slot="hint">Hint Slot<div>This should be removed</div></span>
      </b2b-input>
    `);

    await slotPage.waitForChanges();

    const outerHTML = await slotPage.evaluate(() => {
      const span = document.querySelector('span[slot="hint"]');
      return span.outerHTML;
    });

    expect(outerHTML).toBe('<span slot="hint">Hint Slot</span>');
  });
});
