import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { useOfflineStatus } from "./use-offline-status";

function setOnline(value: boolean) {
  Object.defineProperty(navigator, "onLine", { value, writable: true, configurable: true });
}

describe("useOfflineStatus", () => {
  beforeEach(() => {
    setOnline(true);
  });

  it("returns isOffline=false when navigator.onLine is true", () => {
    setOnline(true);
    const { result } = renderHook(() => useOfflineStatus());
    expect(result.current.isOffline).toBe(false);
  });

  it("returns isOffline=true when navigator.onLine is false", () => {
    setOnline(false);
    const { result } = renderHook(() => useOfflineStatus());
    expect(result.current.isOffline).toBe(true);
  });

  it("updates to true when offline event fires", () => {
    setOnline(true);
    const { result } = renderHook(() => useOfflineStatus());
    expect(result.current.isOffline).toBe(false);
    act(() => { window.dispatchEvent(new Event("offline")); });
    expect(result.current.isOffline).toBe(true);
  });

  it("updates to false when online event fires", () => {
    setOnline(false);
    const { result } = renderHook(() => useOfflineStatus());
    expect(result.current.isOffline).toBe(true);
    act(() => { window.dispatchEvent(new Event("online")); });
    expect(result.current.isOffline).toBe(false);
  });

  it("removes event listeners on unmount", () => {
    const removeSpy = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderHook(() => useOfflineStatus());
    unmount();
    expect(removeSpy).toHaveBeenCalledWith("online", expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith("offline", expect.any(Function));
  });
});
