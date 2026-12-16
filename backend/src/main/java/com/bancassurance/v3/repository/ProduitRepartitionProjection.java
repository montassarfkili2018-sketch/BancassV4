package com.bancassurance.v3.repository;

import java.math.BigDecimal;

public class ProduitRepartitionProjection {
    private final String produitCode;
    private final Long count;
    private final BigDecimal montantTtc;

    public ProduitRepartitionProjection(String produitCode, Long count, BigDecimal montantTtc) {
        this.produitCode = produitCode;
        this.count = count;
        this.montantTtc = montantTtc;
    }

    public String getProduitCode() {
        return produitCode;
    }

    public Long getCount() {
        return count;
    }

    public BigDecimal getMontantTtc() {
        return montantTtc;
    }
}
