package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
)

const crawlerAPIURL = "https://crawler.algolia.com/api"

// updateCrawler sends a crawler config file to the Crawler API.
//
// The config omits apiKey. The Crawler API only updates the top-level keys it
// receives, so the crawler keeps the API key set in the Algolia dashboard.
// The config also omits appId, which comes from ALGOLIA_APP_ID.
//
// Each action names its record extractor in recordExtractorFile, a JavaScript
// file next to the config. It is sent as the function source.
func updateCrawler(apiURL, configPath, crawlerID, userID, crawlerAPIKey, appID string) (string, error) {
	data, err := os.ReadFile(configPath)
	if err != nil {
		return "", err
	}

	var cfg map[string]any
	if err := json.Unmarshal(data, &cfg); err != nil {
		return "", fmt.Errorf("parse %s: %w", configPath, err)
	}
	if _, ok := cfg["apiKey"]; ok {
		return "", fmt.Errorf("%s must not contain apiKey", configPath)
	}
	cfg["appId"] = appID

	actions, _ := cfg["actions"].([]any)
	if len(actions) == 0 {
		return "", fmt.Errorf("%s must contain actions", configPath)
	}
	for _, a := range actions {
		action, _ := a.(map[string]any)
		file, _ := action["recordExtractorFile"].(string)
		if file == "" {
			return "", fmt.Errorf("every action in %s needs a recordExtractorFile", configPath)
		}
		source, err := os.ReadFile(filepath.Join(filepath.Dir(configPath), file))
		if err != nil {
			return "", err
		}
		delete(action, "recordExtractorFile")
		action["recordExtractor"] = map[string]string{
			"__type": "function",
			"source": strings.TrimSuffix(strings.TrimSpace(string(source)), ";"),
		}
	}

	body, err := json.Marshal(cfg)
	if err != nil {
		return "", err
	}
	req, err := http.NewRequest(http.MethodPatch, apiURL+"/1/crawlers/"+crawlerID+"/config", bytes.NewReader(body))
	if err != nil {
		return "", err
	}
	req.SetBasicAuth(userID, crawlerAPIKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("crawler API returned %s: %s", resp.Status, respBody)
	}

	var ack struct {
		TaskID string `json:"taskId"`
	}
	if err := json.Unmarshal(respBody, &ack); err != nil {
		return "", fmt.Errorf("parse crawler API response: %w", err)
	}
	return ack.TaskID, nil
}
