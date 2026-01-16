import { fetchJson } from '~/utils/async'
import type { AssetSummary } from '../types'
import type { FundingRatesAdapter } from './types'

const LIGHTER_BASE_URL = 'https://mainnet.zklighter.elliot.ai'
const LIGHTER_FUNDING_RATES_URL = `${LIGHTER_BASE_URL}/api/v1/funding-rates`

type LighterFundingRate = {
	market_id: number
	exchange: string
	symbol: string
	rate: number
}

type LighterFundingRatesResponse = {
	code: number
	message?: string
	funding_rates: LighterFundingRate[]
}

export const lighterAdapter: FundingRatesAdapter = {
	protocol: {
		id: 'lighter',
		name: 'Lighter',
		slug: 'lighter',
		logo: 'https://icons.llama.fi/lighter.png'
	},
	intervalHours: 4,
	async fetchRates(assets: AssetSummary[]) {
		const response = (await fetchJson(LIGHTER_FUNDING_RATES_URL, { timeout: 30_000 })) as LighterFundingRatesResponse

		const rows = Array.isArray(response?.funding_rates) ? response.funding_rates : []
		const fundingBySymbol = new Map<string, number>()

		rows.forEach((row) => {
			if (row.exchange !== 'lighter') return
			const symbol = row.symbol?.toUpperCase()
			if (!symbol) return
			if (typeof row.rate !== 'number') return
			fundingBySymbol.set(symbol, Number((row.rate * 100).toFixed(4)))
		})

		const rates: Record<string, number | null> = {}
		assets.forEach((asset) => {
			const symbol = asset.symbol.toUpperCase()
			rates[symbol] = fundingBySymbol.has(symbol) ? fundingBySymbol.get(symbol)! : null
		})

		return rates
	}
}
