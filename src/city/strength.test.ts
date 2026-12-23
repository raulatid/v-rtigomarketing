import { describe, expect, it } from 'vitest'
import { strengthOf } from './strength'

const desk = { phone: false, memory: 8, cores: 8 }
describe('how much city a device can move', () => {
  it.each([
    'Apple GPU', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 Ti Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (AMD, AMD Radeon RX 6600 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics Direct3D11)',
  ])('all of it for %s', (card) => { expect(strengthOf(card, desk)).toBe('full') })
  it.each([
    'ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (AMD, AMD Radeon(TM) Vega 8 Graphics Direct3D11)', 'ANGLE (NVIDIA, NVIDIA GeForce MX150 Direct3D11)',
    'ANGLE (NVIDIA, NVIDIA GeForce 940M Direct3D11)', 'Mali-G57', '',
  ])('the light one for %s', (card) => { expect(strengthOf(card, desk)).toBe('light') })
  it('the light one for telephones, and for whoever has little of anything', () => {
    expect(strengthOf('Apple GPU', { ...desk, phone: true })).toBe('light')
    expect(strengthOf('NVIDIA GeForce RTX 3060', { ...desk, memory: 4 })).toBe('light')
    expect(strengthOf('NVIDIA GeForce RTX 3060', { ...desk, cores: 4 })).toBe('light')
  })
  it.each(['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 'llvmpipe (LLVM 15.0.7, 256 bits)', 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)'])('none for %s', (card) => {
    expect(strengthOf(card, desk)).toBe('none')
  })
})
