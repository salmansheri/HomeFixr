package com.homefixr.backend.support.internal;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UnansweredQuestionRepository extends JpaRepository<UnansweredQuestion, Long> {

    Page<UnansweredQuestion> findByHandledFalseOrderByCreatedAtDesc(Pageable page);
}
