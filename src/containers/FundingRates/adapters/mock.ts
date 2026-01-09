import type { AssetSummary, ProtocolMeta } from '../types'
import type { FundingRatesAdapter } from './types'

const pickRate = () => {
	const base = Math.random() * 0.015
	const sign = Math.random() > 0.5 ? 1 : -1
	return Number((base * sign * 100).toFixed(3))
}

export const createMockAdapter = (protocol: ProtocolMeta, intervalHours = 4): FundingRatesAdapter => ({
	protocol,
	intervalHours,
	async fetchRates(assets: AssetSummary[]) {
		const rates: Record<string, number | null> = {}
		assets.forEach((asset, idx) => {
			const show = idx % 5 !== 0
			rates[asset.symbol] = show ? pickRate() : null
		})
		return rates
	}
})
