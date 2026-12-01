package com.example.demo.dto;

public class VersionCompareDto {

    private Long sourceVersionId;
    private Long targetVersionId;
    private String sourceContent;
    private String targetContent;
    private String differenceSummary;

    public Long getSourceVersionId() {
        return sourceVersionId;
    }

    public void setSourceVersionId(Long sourceVersionId) {
        this.sourceVersionId = sourceVersionId;
    }

    public Long getTargetVersionId() {
        return targetVersionId;
    }

    public void setTargetVersionId(Long targetVersionId) {
        this.targetVersionId = targetVersionId;
    }

    public String getSourceContent() {
        return sourceContent;
    }

    public void setSourceContent(String sourceContent) {
        this.sourceContent = sourceContent;
    }

    public String getTargetContent() {
        return targetContent;
    }

    public void setTargetContent(String targetContent) {
        this.targetContent = targetContent;
    }

    public String getDifferenceSummary() {
        return differenceSummary;
    }

    public void setDifferenceSummary(String differenceSummary) {
        this.differenceSummary = differenceSummary;
    }
}