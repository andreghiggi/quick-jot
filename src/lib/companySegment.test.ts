import { describe, expect, it } from 'vitest';
import { getLoginProfile, getProfileHome, profileUsesTableService, resolveCompanyProfile } from './companyProfile';
import { isModuleSelectable, segmentAccessUrl, segmentFromModules } from './companySegment';

const enabled = (...names: string[]) => (name: string) => names.includes(name);

describe('perfil da empresa pelos módulos', () => {
  it('Varejo e Floricultura vêm do próprio módulo; sem perfil é restaurante', () => {
    expect(resolveCompanyProfile(enabled('varejo', 'mercado'))).toBe('varejo');
    expect(resolveCompanyProfile(enabled('floricultura'))).toBe('floricultura');
    expect(resolveCompanyProfile(enabled('mercado'))).toBe('restaurant');
  });

  it('Varejo e Floricultura juntos não assumem nenhum dos dois perfis', () => {
    expect(resolveCompanyProfile(enabled('varejo', 'floricultura'))).toBe('restaurant');
  });
});

describe('tela inicial do perfil', () => {
  it('Varejo abre direto no Frente de Caixa, mesmo com PDV V2 ligado', () => {
    expect(getProfileHome(resolveCompanyProfile(enabled('varejo', 'mercado', 'pdv_v2')), true)).toBe('/frente-caixa');
  });

  it('Varejo sem Frente de Caixa não redireciona, para não entrar em ciclo', () => {
    expect(getProfileHome('varejo', false)).toBe(null);
  });

  it('restaurante, floricultura e loja só Mercado seguem a regra antiga', () => {
    expect(getProfileHome('restaurant', true)).toBe(null);
    expect(getProfileHome('floricultura', true)).toBe(null);
  });
});

describe('login do Varejo', () => {
  it('o perfil vem só do link e o Varejo não tem acesso de garçom', () => {
    expect(getLoginProfile('?perfil=varejo')).toBe('varejo');
    expect(getLoginProfile('')).toBe('restaurant');
    expect(getLoginProfile('?perfil=qualquer')).toBe('restaurant');
    expect(profileUsesTableService('varejo')).toBe(false);
    expect(profileUsesTableService('restaurant')).toBe(true);
  });
});

describe('tipo de negócio e módulos disponíveis', () => {
  it('lê o tipo de negócio dos módulos ativos', () => {
    expect(segmentFromModules(enabled('varejo', 'mercado'))).toBe('varejo');
    expect(segmentFromModules(enabled('floricultura'))).toBe('floricultura');
    expect(segmentFromModules(enabled('pdv_v2', 'mesas'))).toBe('food');
  });

  it('Varejo não oferece Frente de Caixa nem módulos de restaurante e floricultura', () => {
    for (const name of ['mercado', 'cardapio', 'pdv', 'pdv_v2', 'mesas', 'cardapio_mesa', 'floricultura', 'varejo']) {
      expect(isModuleSelectable('varejo', name)).toBe(false);
    }
  });

  it('Varejo mantém Financeiro, fiscais, WhatsApp e campanhas selecionáveis', () => {
    for (const name of ['financeiro', 'fiscal', 'nfe', 'nfse', 'whatsapp', 'sales_campaigns', 'pinpdv_v1']) {
      expect(isModuleSelectable('varejo', name)).toBe(true);
    }
  });

  it('Food mantém todos os módulos de hoje, menos os perfis', () => {
    for (const name of ['pdv', 'pdv_v2', 'mesas', 'cardapio_mesa', 'mercado', 'cardapio', 'financeiro', 'fiscal']) {
      expect(isModuleSelectable('food', name)).toBe(true);
    }
    expect(isModuleSelectable('food', 'floricultura')).toBe(false);
    expect(isModuleSelectable('food', 'varejo')).toBe(false);
  });

  it('Floricultura não oferece mesas', () => {
    expect(isModuleSelectable('floricultura', 'mesas')).toBe(false);
    expect(isModuleSelectable('floricultura', 'pdv_v2')).toBe(true);
  });

  it('cada tipo de negócio tem o seu link de acesso', () => {
    expect(segmentAccessUrl('varejo')).toBe('https://app.comandatech.com.br/varejo');
    expect(segmentAccessUrl('floricultura')).toBe('https://app.comandatech.com.br/floricultura');
    expect(segmentAccessUrl('food')).toBe('https://app.comandatech.com.br/auth');
  });
});
