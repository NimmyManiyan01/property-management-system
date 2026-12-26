package com.kaizen.pma.modules.agent;

import org.springframework.context.annotation.Profile;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import static com.kaizen.pma.modules.agent.AgentModels.*;

@RestController
@RequestMapping("/api/v1/public/agent-profile")
@Profile("demo")
class PublicProfileController {
    private final PortfolioService portfolio;

    PublicProfileController(PortfolioService portfolio) { this.portfolio=portfolio; }

    @GetMapping("/{username}/photo")
    ResponseEntity<byte[]> photo(@PathVariable String username) {
        ProfilePhotoContent content=portfolio.publicProfilePhotoContent(username);
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(content.contentType()))
            .header("Content-Disposition","inline; filename=\""+content.fileName()+"\"")
            .body(content.content());
    }
}
