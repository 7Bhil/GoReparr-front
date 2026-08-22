import { describe, it, expect } from 'vitest'
import { beninData } from '@/data/benin'

describe('Official GoRéparr Data & Domains Validation', () => {
  it('should contain official Benin departments and communes', () => {
    expect(beninData.departments).toBeDefined()
    expect(beninData.departments.length).toBeGreaterThan(0)
    
    const littoratDept = beninData.departments.find(d => d.name === 'Littoral')
    expect(littoratDept).toBeDefined()
    expect(littoratDept.communes).toContain('Cotonou')
  })

  it('should flatten all communes for city selectors', () => {
    const allCommunes = beninData.departments.flatMap(d => d.communes)
    expect(allCommunes).toContain('Cotonou')
    expect(allCommunes).toContain('Abomey-Calavi')
    expect(allCommunes).toContain('Porto-Novo')
  })
})
