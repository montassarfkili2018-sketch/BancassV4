package com.bancassurance.v3.controller;

import com.bancassurance.v3.entity.MrhProposition;
import com.bancassurance.v3.repository.MrhPropositionRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/mrh")
public class MrhController {

    private final MrhPropositionRepository repository;

    public MrhController(MrhPropositionRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/propositions")
    public List<MrhProposition> getAll() {
        return repository.findAll();
    }
}
