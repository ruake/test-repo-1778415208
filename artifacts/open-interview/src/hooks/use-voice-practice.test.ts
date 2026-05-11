import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useVoicePractice } from './use-voice-practice';

let mockRecognition: ReturnType<typeof makeMockRecognition>;

function makeMockRecognition() {
  return {
    continuous: false,
    interimResults: false,
    lang: '',
    onresult: null as any,
    onerror: null as any,
    onend: null as any,
    start: vi.fn(),
    stop: vi.fn(),
  };
}

beforeEach(() => {
  mockRecognition = makeMockRecognition();
  // Constructor returns the shared instance so tests can access assigned handlers
  (window as any).SpeechRecognition = vi.fn(() => mockRecognition);
  (window as any).webkitSpeechRecognition = undefined;

  Object.defineProperty(window, 'speechSynthesis', {
    value: { cancel: vi.fn(), speak: vi.fn(), getVoices: vi.fn().mockReturnValue([{ lang: 'en-US', name: 'Test Voice', localService: true }]) },
    writable: true, configurable: true,
  });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', {
    value: vi.fn().mockImplementation((text: string) => ({ text, lang: '' })),
    writable: true, configurable: true,
  });
});

describe('useVoicePractice', () => {
  it('reports isSupported=true when SpeechRecognition is available', () => {
    const { result } = renderHook(() => useVoicePractice());
    expect(result.current.isSupported).toBe(true);
  });

  it('reports isSupported=false when SpeechRecognition is unavailable', () => {
    (window as any).SpeechRecognition = undefined;
    (window as any).webkitSpeechRecognition = undefined;
    const { result } = renderHook(() => useVoicePractice());
    expect(result.current.isSupported).toBe(false);
  });

  it('starts listening and sets isListening=true', () => {
    const { result } = renderHook(() => useVoicePractice());
    act(() => { result.current.startListening(); });
    expect(result.current.isListening).toBe(true);
  });

  it('stops listening and sets isListening=false', () => {
    const { result } = renderHook(() => useVoicePractice());
    act(() => { result.current.startListening(); });
    act(() => { result.current.stopListening(); });
    expect(result.current.isListening).toBe(false);
  });

  it('accumulates transcript from final results', () => {
    const { result } = renderHook(() => useVoicePractice());
    act(() => { result.current.startListening(); });
    act(() => {
      mockRecognition.onresult({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: 'hello world' } }],
      });
    });
    expect(result.current.transcript).toBe('hello world');
  });

  it('resets transcript', () => {
    const { result } = renderHook(() => useVoicePractice());
    act(() => { result.current.startListening(); });
    act(() => {
      mockRecognition.onresult({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: 'some text' } }],
      });
    });
    act(() => { result.current.resetTranscript(); });
    expect(result.current.transcript).toBe('');
  });

  it('calls speechSynthesis.speak when speak() is called', () => {
    const { result } = renderHook(() => useVoicePractice());
    act(() => { result.current.speak('What is a closure?'); });
    expect(window.speechSynthesis.speak).toHaveBeenCalled();
  });

  it('sets isListening=false on recognition error', () => {
    const { result } = renderHook(() => useVoicePractice());
    act(() => { result.current.startListening(); });
    // onerror is assigned by the hook to the shared mockRecognition instance
    act(() => { mockRecognition.onerror({}); });
    expect(result.current.isListening).toBe(false);
  });

  it('cleans up on unmount', () => {
    const { result, unmount } = renderHook(() => useVoicePractice());
    act(() => { result.current.startListening(); });
    unmount();
    expect(mockRecognition.stop).toHaveBeenCalled();
    expect(window.speechSynthesis.cancel).toHaveBeenCalled();
  });
});
