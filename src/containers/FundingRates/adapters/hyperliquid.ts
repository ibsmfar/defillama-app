import { fetchJson } from '~/utils/async'
import type { AssetSummary, FundingRateMap, FundingRatesByInterval } from '../types'
import type { FundingRatesAdapter } from './types'

const HYPERLIQUID_INFO_URL = 'https://api.hyperliquid.xyz/info'

type HyperliquidMeta = {
	universe: Array<{
		name: string
	}>
}

type HyperliquidAssetCtx = {
	funding?: string
}

type HyperliquidFundingHistory = {
	fundingRate?: string
	time?: number
}

const HOUR_MS = 60 * 60 * 1000

const toPercent = (value: number) => Number((value * 100).toFixed(4))
const roundPercent = (value: number) => Number(value.toFixed(4))

async function fetchFundingHistory(coin: string, hours: number): Promise<HyperliquidFundingHistory[]> {
	const endTime = Date.now()
	const startTime = endTime - (hours + 1) * HOUR_MS
	const payload = { type: 'fundingHistory', coin, startTime, endTime }
	const response = await fetchJson(HYPERLIQUID_INFO_URL, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(payload),
		timeout: 30_000
	})

	return Array.isArray(response) ? (response as HyperliquidFundingHistory[]) : []
}

export const hyperliquidAdapter: FundingRatesAdapter = {
	protocol: {
		id: 'hyperliquid',
		name: 'Hyperliquid',
		slug: 'hyperliquid',
		logo: 'https://icons.llama.fi/hyperliquid.png'
	},
	async fetchRates(assets: AssetSummary[]) {
		const payload = { type: 'metaAndAssetCtxs' }
		const response = await fetchJson(HYPERLIQUID_INFO_URL, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload),
			timeout: 30_000
		})

		if (!Array.isArray(response) || response.length < 2) {
			return {}
		}

		const meta = response[0] as HyperliquidMeta
		const assetCtxs = response[1] as HyperliquidAssetCtx[]

		const universe = Array.isArray(meta?.universe) ? meta.universe : []
		const hourlyFundingBySymbol = new Map<string, number>()

		universe.forEach((entry, index) => {
			const symbol = entry?.name?.toUpperCase()
			const funding = assetCtxs?.[index]?.funding
			if (!symbol || funding == null) return

			const numeric = Number(funding)
			if (Number.isNaN(numeric)) return

			// Normalize to percent for UI rendering, rounded to 4 decimals.
			hourlyFundingBySymbol.set(symbol, toPercent(numeric))
		})

		const hourlyRates: FundingRateMap = {}
		const eightHourRates: FundingRateMap = {}
		assets.forEach((asset) => {
			const symbol = asset.symbol.toUpperCase()
			hourlyRates[symbol] = hourlyFundingBySymbol.has(symbol) ? hourlyFundingBySymbol.get(symbol)! : null
		})
		assets.forEach((asset) => {
			const symbol = asset.symbol.toUpperCase()
			const hourly = hourlyRates[symbol]
			eightHourRates[symbol] = hourly == null ? null : roundPercent(hourly * 8)
		})

		const rates: FundingRatesByInterval = {
			'1h': hourlyRates,
			'8h': eightHourRates
		}

		return rates
	}
}
