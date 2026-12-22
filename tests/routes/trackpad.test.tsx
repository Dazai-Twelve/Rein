// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import type React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Route } from "@/routes/trackpad"

const { send } = vi.hoisted(() => ({ send: vi.fn() }))

// Return the route options so the page component can be rendered directly.
vi.mock("@tanstack/react-router", () => ({
	createFileRoute: () => (options: unknown) => ({ options }),
}))

vi.mock("@/hooks/useRemoteConnection", () => ({
	useRemoteConnection: () => ({
		status: "connected",
		send,
		sendCombo: (keys: string[]) => send({ type: "combo", keys }),
	}),
}))

vi.mock("@/hooks/useWebRtcStream", () => ({
	useWebRtcStream: () => ({
		trackActive: false,
		videoStream: null,
		error: null,
		errorHandle: null,
		connecting: false,
		reconnect: () => {},
		activeSessionId: null,
	}),
}))

vi.mock("@/hooks/useKeepAwake", () => ({ useKeepAwake: () => {} }))
vi.mock("@/components/Trackpad/ScreenMirror", () => ({
	ScreenMirror: () => null,
}))

const TrackpadScreen = Route.options.component as unknown as React.ComponentType

// The toolbar and the key panel are rendered once for phones and once for desktop.
const press = (label: string) =>
	fireEvent.pointerDown(screen.getAllByLabelText(label)[0])

const hold = (label: string) => {
	press("Modifier")
	press(label)
	press("Modifier")
}

const phoneKeyboard = () => screen.getByRole("textbox")
const typeEnter = () => fireEvent.keyDown(phoneKeyboard(), { key: "Enter" })
const typeBackspace = () =>
	fireEvent.input(phoneKeyboard(), { target: { value: "" } })

describe("trackpad keyboard with held keys", () => {
	beforeEach(() => {
		send.mockClear()
		render(<TrackpadScreen />)
	})

	afterEach(cleanup)

	it("sends plain Enter and Backspace when nothing is held", () => {
		typeEnter()
		typeBackspace()
		expect(send.mock.calls).toEqual([
			[{ type: "key", key: "enter" }],
			[{ type: "key", key: "backspace" }],
		])
	})

	it("combines a held Shift with Enter", () => {
		hold("Shift")
		typeEnter()
		expect(send.mock.calls).toEqual([
			[{ type: "combo", keys: ["shift", "enter"] }],
		])
	})

	it("combines a held Ctrl with Backspace", () => {
		hold("Ctrl")
		typeBackspace()
		expect(send.mock.calls).toEqual([
			[{ type: "combo", keys: ["control", "backspace"] }],
		])
	})

	it("adds Enter to the held keys while they are being chosen", () => {
		press("Modifier")
		press("Ctrl")
		typeEnter()
		expect(send).not.toHaveBeenCalled()
		expect(screen.getByText("control + enter")).toBeTruthy()
	})
})
