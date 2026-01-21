import type { AssetSummary, FundingRateMap, FundingRatesByInterval } from '../types'
import type { FundingRatesAdapter } from './types'

const LIGHTER_BASE_URL = 'https://mainnet.zklighter.elliot.ai'
const LIGHTER_WS_URL = `${LIGHTER_BASE_URL.replace('https', 'wss')}/stream?encoding=json&readonly=true`

type LighterMarketStats = {
	symbol?: string
	current_funding_rate?: string | number
	funding_rate?: string | number
}

const roundRate = (value: number) => Number(value.toFixed(4))

async function fetchHourlyRatesFromWebSocket(): Promise<Map<string, number>> {
	if (typeof WebSocket === 'undefined') {
		throw new Error('WebSocket is not available in this runtime')
	}

	return new Promise((resolve, reject) => {
		const ws = new WebSocket(LIGHTER_WS_URL)
		const timeout = setTimeout(() => {
			ws.close()
			reject(new Error('Timed out waiting for Lighter market stats'))
		}, 8000)

		const cleanup = () => clearTimeout(timeout)

		ws.addEventListener('open', () => {
			ws.send(JSON.stringify({ type: 'subscribe', channel: 'market_stats/all' }))
		})

		ws.addEventListener('message', (event) => {
			const payload = typeof event.data === 'string' ? event.data : event.data.toString()

			let data: any
			try {
				data = JSON.parse(payload)
			} catch (error) {
				return
			}

			if (!data || !data.market_stats || typeof data.market_stats !== 'object') return
			if (data.type !== 'subscribed/market_stats' && data.type !== 'update/market_stats') return

			const entries = Object.values(data.market_stats) as LighterMarketStats[]
			const map = new Map<string, number>()

			entries.forEach((entry) => {
				const symbol = entry?.symbol?.toUpperCase()
				const raw = entry?.current_funding_rate ?? entry?.funding_rate
				const numeric = Number(raw)
				if (!symbol || Number.isNaN(numeric)) return
				// WS returns hourly rates already in percent terms.
				map.set(symbol, roundRate(numeric))
			})

			if (map.size === 0) return
			cleanup()
			ws.close()
			resolve(map)
		})

		ws.addEventListener('error', () => {
			cleanup()
			ws.close()
			reject(new Error('Failed to connect to Lighter websocket'))
		})
	})
}

export const lighterAdapter: FundingRatesAdapter = {
	protocol: {
		id: 'lighter',
		name: 'Lighter',
		slug: 'lighter',
		logo: 'https://icons.llama.fi/lighter.png'
	},
	async fetchRates(assets: AssetSummary[]) {
		let hourlyMap = new Map<string, number>()
		try {
			hourlyMap = await fetchHourlyRatesFromWebSocket()
		} catch (error) {
			hourlyMap = new Map()
		}

		const hourlyRates: FundingRateMap = {}
		const eightHourRates: FundingRateMap = {}
		assets.forEach((asset) => {
			const symbol = asset.symbol.toUpperCase()
			hourlyRates[symbol] = hourlyMap.has(symbol) ? hourlyMap.get(symbol)! : null
			const hourly = hourlyRates[symbol]
			eightHourRates[symbol] = hourly == null ? null : roundRate(hourly * 8)
		})

		const rates: FundingRatesByInterval = {
			'1h': hourlyRates,
			'8h': eightHourRates
		}

		return rates
	}
}
